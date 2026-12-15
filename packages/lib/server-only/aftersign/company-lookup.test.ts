import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { lookupCompanyByEik } from './company-lookup';

// A stand-in for aftersign-bridge on a local port: the real HTTP call is made, only the far end is ours.
type Reply = { status: number; body: string };

let server: Server;
let reply: Reply = { status: 200, body: '{}' };
let requests: { url: string; key: string | undefined }[] = [];

const foundBody = {
  status: 'found',
  company: {
    eik: '831902088',
    legalName: 'ПРИМЕРНА ФИРМА',
    legalForm: 'ООД',
    address: 'ул. Примерна 1',
    managers: [
      { name: 'Иван Петров Иванов', role: 'Управител' },
      { name: 'Мария Георгиева Димитрова', role: 'Управител' },
    ],
    representationMode: 'unknown',
    active: true,
  },
};

beforeAll(async () => {
  server = createServer((req, res) => {
    requests.push({ url: req.url ?? '', key: req.headers['x-aftersign-key']?.toString() });
    res.writeHead(reply.status, { 'Content-Type': 'application/json' });
    res.end(reply.body);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  const { port } = server.address() as AddressInfo;

  process.env.NEXT_PRIVATE_SIGNIN_ACCESS_URL = `http://127.0.0.1:${port}/access/signin`;
  process.env.NEXT_PRIVATE_SIGNIN_ACCESS_KEY = 'test-key';
});

afterEach(() => {
  requests = [];
});

afterAll(async () => {
  delete process.env.NEXT_PRIVATE_SIGNIN_ACCESS_URL;
  delete process.env.NEXT_PRIVATE_SIGNIN_ACCESS_KEY;

  await new Promise((resolve) => server.close(resolve));
});

describe('lookupCompanyByEik', () => {
  it('asks the bridge for the normalised number and returns the company with its representatives', async () => {
    reply = { status: 200, body: JSON.stringify(foundBody) };

    const result = await lookupCompanyByEik('BG 831 902 088');

    expect(requests).toEqual([{ url: '/lookup/bg/831902088', key: 'test-key' }]);
    expect(result).toEqual({
      status: 'found',
      company: {
        eik: '831902088',
        legalName: 'ПРИМЕРНА ФИРМА',
        legalForm: 'ООД',
        managers: foundBody.company.managers,
        active: true,
      },
    });
  });

  it('does not call the bridge for a number with a wrong check digit', async () => {
    const result = await lookupCompanyByEik('831902089');

    expect(result).toEqual({ status: 'invalid' });
    expect(requests).toEqual([]);
  });

  it('passes "not found" through', async () => {
    reply = { status: 200, body: JSON.stringify({ status: 'not_found' }) };

    expect(await lookupCompanyByEik('831902088')).toEqual({ status: 'not_found' });
  });

  it('reports the register as unavailable when the daily limit is reached', async () => {
    reply = { status: 200, body: JSON.stringify({ status: 'unavailable', reason: 'daily_limit' }) };

    expect(await lookupCompanyByEik('831902088')).toEqual({ status: 'unavailable' });
  });

  it('reports unavailable when the bridge refuses the key or answers with something else', async () => {
    reply = { status: 401, body: JSON.stringify({ error: 'unauthorized' }) };
    expect(await lookupCompanyByEik('831902088')).toEqual({ status: 'unavailable' });

    reply = { status: 200, body: '<html>proxy error</html>' };
    expect(await lookupCompanyByEik('831902088')).toEqual({ status: 'unavailable' });
  });

  it('reports unavailable when no bridge is configured', async () => {
    const url = process.env.NEXT_PRIVATE_SIGNIN_ACCESS_URL;
    delete process.env.NEXT_PRIVATE_SIGNIN_ACCESS_URL;

    try {
      expect(await lookupCompanyByEik('831902088')).toEqual({ status: 'unavailable' });
      expect(requests).toEqual([]);
    } finally {
      process.env.NEXT_PRIVATE_SIGNIN_ACCESS_URL = url;
    }
  });
});
