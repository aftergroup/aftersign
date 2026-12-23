import { createServer, type Server } from 'node:http';
import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { env } from '@documenso/lib/utils/env';
import type { Page } from '@playwright/test';

import { WEBAPP_ORIGIN_HEADERS } from './authentication';

/** Emails at this domain stand for people the access check lets in, so for our own team. */
export const STAFF_DOMAIN = 'staff.test';

/**
 * The server under test talks to these two addresses, so the fake has to listen where the server
 * was told to look. See "Customer setups" in the README for the settings.
 */
export const hasFakeSignIn = () => {
  const wellKnown = env('NEXT_PRIVATE_OIDC_WELL_KNOWN') ?? '';
  const access = env('NEXT_PRIVATE_SIGNIN_ACCESS_URL') ?? '';

  return wellKnown.startsWith('http://localhost:') && access.startsWith('http://localhost:');
};

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** A sign-in service and an access check in one: whoever `signInAs` names is signed in. */
export const startFakeSignIn = async (): Promise<Server> => {
  const base = new URL(env('NEXT_PRIVATE_OIDC_WELL_KNOWN') ?? '').origin;

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', base);
    const chunks: Buffer[] = [];

    for await (const chunk of req) {
      chunks.push(chunk);
    }

    const body = Buffer.concat(chunks).toString();

    const reply = (value: unknown) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(value));
    };

    if (url.pathname === '/token') {
      const code = Buffer.from(new URLSearchParams(body).get('code') ?? '', 'base64url').toString();
      const [email, sub] = code.split(' ');

      reply({
        access_token: 'access',
        token_type: 'Bearer',
        expires_in: 3600,
        id_token: [part({ alg: 'none' }), part({ sub, email, name: email, email_verified: true }), 'x'].join('.'),
      });
    } else if (url.pathname === '/access') {
      reply({ allowed: String(JSON.parse(body).email).endsWith(`@${STAFF_DOMAIN}`) });
    } else {
      reply({
        authorization_endpoint: `${base}/authorize`,
        token_endpoint: `${base}/token`,
        scopes_supported: ['openid', 'email', 'profile'],
      });
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(Number(new URL(base).port), resolve);
  });

  return server;
};

/** `account` is the permanent id of the After account. It stays the same when someone changes their email. */
export const signInAs = async (page: Page, email: string, redirectPath = '/', account = email) => {
  await page.context().clearCookies();

  const response = await page.request.post(`${NEXT_PUBLIC_WEBAPP_URL()}/api/auth/oauth/authorize/oidc`, {
    headers: WEBAPP_ORIGIN_HEADERS,
    data: {
      redirectPath,
    },
  });

  const { redirectUrl } = await response.json();
  const state = new URL(redirectUrl).searchParams.get('state') ?? '';
  const code = Buffer.from(`${email} ${account}`).toString('base64url');

  await page.goto(
    `${NEXT_PUBLIC_WEBAPP_URL()}/api/auth/callback/oidc?${new URLSearchParams({ code, state }).toString()}`,
  );
};
