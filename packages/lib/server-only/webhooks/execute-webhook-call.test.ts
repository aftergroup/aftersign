import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let received: IncomingHttpHeaders = {};

const server = createServer((req, res) => {
  received = req.headers;
  res.end('{}');
});

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
});

afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});

describe('executeWebhookCall', () => {
  it('sends the secret in our header and in the former one', async () => {
    // Read when the module loads.
    vi.stubEnv('NEXT_PRIVATE_WEBHOOK_SSRF_BYPASS_HOSTS', '127.0.0.1');

    const { executeWebhookCall } = await import('./execute-webhook-call');
    const { port } = server.address() as AddressInfo;

    const result = await executeWebhookCall({
      url: `http://127.0.0.1:${port}/hook`,
      body: { event: 'DOCUMENT_SENT' },
      secret: 'hook-secret',
    });

    expect(result.success).toBe(true);
    expect(received['x-aftersign-secret']).toBe('hook-secret');
    expect(received['x-documenso-secret']).toBe('hook-secret');
  });
});
