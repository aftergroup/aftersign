// Loads AfterSign's secrets from OpenBao (kv/apps/app-aftersign, fed from Bitwarden "aftersign/<KEY>")
// so no secret value is ever stored in Coolify env. Adapted from aftergroup/bulkaz-app news-agent start.mjs.
//
//   node bao-env.mjs --exec <cmd> [args...]          load secrets, then run cmd with them in its env
//   node bao-env.mjs --write KEY=/path [KEY=/path]   load secrets, write each KEY to a file (for Postgres)
//
// Without BAO_LOGINS it falls back to plain env, so local and upstream-style setups keep working.
import { spawn } from 'node:child_process';
import { chmodSync, chownSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const E = process.env;
const log = (...a) => console.log(new Date().toISOString(), '[bao-env]', ...a);

const loadFromOpenBao = async () => {
  if (!E.BAO_LOGINS) {
    return null;
  }

  let logins;
  try {
    logins = JSON.parse(E.BAO_LOGINS);
  } catch {
    throw new Error('BAO_LOGINS is not valid JSON');
  }

  const base = (E.BAO_ADDR || 'https://vault.aftergroup.org').replace(/\/$/, '');
  const mount = (E.BAO_KV_MOUNT || 'kv').replace(/^\/|\/$/g, '');
  const paths = Object.keys(logins);
  const tokens = [];
  const data = {};

  for (const p of paths) {
    const r = await fetch(`${base}/v1/auth/approle/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role_id: logins[p].role_id, secret_id: logins[p].secret_id }),
    });
    if (!r.ok) {
      throw new Error(`OpenBao AppRole login for ${p} failed: HTTP ${r.status}`);
    }
    const token = (await r.json())?.auth?.client_token;
    if (!token) {
      throw new Error(`OpenBao AppRole login for ${p} returned no token`);
    }
    tokens.push(token);

    const res = await fetch(`${base}/v1/${mount}/data/${p}`, { headers: { 'x-vault-token': token } });
    if (!res.ok) {
      throw new Error(`OpenBao read ${mount}/${p} failed: HTTP ${res.status}`);
    }
    data[p] = (await res.json())?.data?.data || {};
  }

  for (const t of tokens) {
    fetch(`${base}/v1/auth/token/revoke-self`, { method: 'POST', headers: { 'x-vault-token': t } }).catch(() => {});
  }
  delete E.BAO_LOGINS;

  const loaded = [];
  const missing = [];
  const set = (k, v) => {
    if (typeof v !== 'string' || E[k]) {
      return;
    }
    E[k] = v;
    loaded.push(k);
  };

  if (E.BAO_ENV_MAP) {
    for (const entry of E.BAO_ENV_MAP.split(',').map((s) => s.trim()).filter(Boolean)) {
      const m = entry.match(/^([A-Za-z_][A-Za-z0-9_]*)=([^#]+)#(.+)$/);
      if (!m) {
        throw new Error(`bad BAO_ENV_MAP entry: ${entry}`);
      }
      const [, target, p, key] = m;
      const v = data[p.trim()]?.[key.trim()];
      if (v === undefined) {
        missing.push(`${target} (${p}#${key})`);
      } else {
        set(target, v);
      }
    }
  } else {
    for (const p of paths) {
      for (const [k, v] of Object.entries(data[p])) {
        set(k, v);
      }
    }
  }

  return { paths, loaded, missing };
};

// The DB password lives in OpenBao once; the connection URL is derived so it never has to be stored.
const deriveDatabaseUrl = () => {
  if (E.NEXT_PRIVATE_DATABASE_URL || !E.POSTGRES_PASSWORD) {
    return;
  }
  const user = E.POSTGRES_USER || 'aftersign';
  const db = E.POSTGRES_DB || 'aftersign';
  const host = E.POSTGRES_HOST || 'database';
  E.NEXT_PRIVATE_DATABASE_URL = `postgres://${user}:${encodeURIComponent(E.POSTGRES_PASSWORD)}@${host}:5432/${db}`;
  log('NEXT_PRIVATE_DATABASE_URL derived from POSTGRES_PASSWORD');
};

try {
  const r = await loadFromOpenBao();
  if (r) {
    log(`secrets from OpenBao ${r.paths.join(', ')}: ${r.loaded.join(', ') || '(none new)'}`);
    if (r.missing.length) {
      log(`! not found in OpenBao: ${r.missing.join(', ')}`);
    }
  }
  deriveDatabaseUrl();
} catch (e) {
  console.error(new Date().toISOString(), '[bao-env]', e.message);
  process.exit(1);
}

const [mode, ...rest] = process.argv.slice(2);

if (mode === '--write') {
  const owner = E.BAO_WRITE_OWNER ? E.BAO_WRITE_OWNER.split(':').map(Number) : null;
  for (const spec of rest) {
    const [key, file] = spec.split('=');
    if (!E[key]) {
      console.error(`[bao-env] ${key} is not set, cannot write ${file}`);
      process.exit(1);
    }
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, E[key], { mode: 0o400 });
    if (owner) {
      chownSync(file, owner[0], owner[1]);
    }
    chmodSync(file, 0o400);
    log(`wrote ${key} to ${file}`);
  }
  process.exit(0);
}

if (mode === '--exec' && rest.length) {
  const child = spawn(rest[0], rest.slice(1), { stdio: 'inherit', env: E });
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) {
    process.on(sig, () => child.kill(sig));
  }
  child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 0)));
} else {
  console.error('usage: bao-env.mjs --exec <cmd> [args...] | --write KEY=/path ...');
  process.exit(2);
}
