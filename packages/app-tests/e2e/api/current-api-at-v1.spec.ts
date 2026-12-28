import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { createApiToken } from '@documenso/lib/server-only/public-api/create-api-token';
import { seedBlankDocument } from '@documenso/prisma/seed/documents';
import { seedUser } from '@documenso/prisma/seed/users';
import { expect, test } from '@playwright/test';

import { apiSignin } from '../fixtures/authentication';

const V1_URL = `${NEXT_PUBLIC_WEBAPP_URL()}/api/v1`;
const FOREIGN_ORIGIN = 'https://evil.example.com';

const seedDocumentWithToken = async () => {
  const { user, team } = await seedUser();
  const document = await seedBlankDocument(user, team.id);
  const { token } = await createApiToken({
    userId: user.id,
    teamId: team.id,
    tokenName: 'v1',
    expiresIn: null,
  });

  return { user, team, document, headers: { Authorization: `Bearer ${token}` } };
};

test('[API_V1]: reads, changes and downloads through the current API', async ({ request }) => {
  const { document, headers } = await seedDocumentWithToken();

  const updated = await request.post(`${V1_URL}/envelope/update`, {
    headers,
    data: {
      envelopeId: document.id,
      data: { title: 'Renamed through v1' },
    },
  });

  expect(updated.status()).toBe(200);

  const read = await request.get(`${V1_URL}/envelope/${document.id}`, { headers });
  const envelope = await read.json();

  expect(envelope.title).toBe('Renamed through v1');

  const file = await request.get(`${V1_URL}/envelope/item/${envelope.envelopeItems[0].id}/download?version=original`, {
    headers,
  });

  expect(file.status()).toBe(200);
  expect(file.headers()['content-type']).toContain('application/pdf');
});

test('[API_V1]: another team cannot read the envelope, nor can anyone without a token', async ({ request }) => {
  const { document } = await seedDocumentWithToken();
  const { headers: otherHeaders } = await seedDocumentWithToken();

  const other = await request.get(`${V1_URL}/envelope/${document.id}`, { headers: otherHeaders });
  const anonymous = await request.get(`${V1_URL}/envelope/${document.id}`);

  expect(other.status()).toBe(404);
  expect(anonymous.status()).toBe(401);
});

test('[API_V1]: the old routes still answer next to the current ones', async ({ request }) => {
  const { headers } = await seedDocumentWithToken();

  const documents = await request.get(`${V1_URL}/documents`, { headers });
  const templates = await request.get(`${V1_URL}/templates`, { headers });
  const me = await request.get(`${V1_URL}/me`, { headers });

  expect((await documents.json()).documents).toHaveLength(1);
  expect((await templates.json()).templates).toEqual([]);
  expect(me.status()).toBe(200);

  // Without `Bearer` or `api_` the current API answers 403 before it looks at the token. The old one must not.
  const oldStyleToken = await request.post(`${V1_URL}/documents/1/send`, {
    headers: { Authorization: 'token-without-prefix' },
    data: {},
  });

  expect(oldStyleToken.status()).toBe(401);
});

test('[API_V1]: a page of someone else cannot use the session of a signed in user', async ({ page }) => {
  const { user, team, document } = await seedDocumentWithToken();

  await apiSignin({ page, email: user.email });

  const change = async (origin: string) =>
    page.context().request.post(`${V1_URL}/envelope/update`, {
      headers: { Origin: origin, 'x-team-id': String(team.id) },
      data: {
        envelopeId: document.id,
        data: { title: 'Changed by session' },
      },
    });

  expect((await change(FOREIGN_ORIGIN)).status()).toBe(403);
  expect((await change(NEXT_PUBLIC_WEBAPP_URL())).status()).toBe(200);
});
