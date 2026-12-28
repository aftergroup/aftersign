import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { expect, test } from '@playwright/test';

for (const version of ['v1', 'v2']) {
  test(`[API_REFERENCE]: ${version} shows our name only`, async ({ request }) => {
    const res = await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/${version}/openapi.json`);

    expect(res.ok()).toBeTruthy();

    const document = await res.json();
    const mentions = JSON.stringify(document).match(/.{0,40}documen(?:so|\.so).{0,40}/gi) ?? [];

    expect(document.info.title).toBe('Aftersign API');
    expect(Object.keys(document.paths).length).toBeGreaterThan(10);
    expect(mentions).toEqual([]);
  });
}

test('[API_REFERENCE]: the v1 reference opens on our own site', async ({ request }) => {
  const res = await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/v1/openapi`, { maxRedirects: 0 });

  expect(res.status()).toBe(302);
  expect(res.headers()['location']).toBe('/api/v1/openapi.json');
});

test('[API_REFERENCE]: v1 and v2 are the same API, each under its own address', async ({ request }) => {
  const [v1, v2] = await Promise.all(
    ['v1', 'v2'].map(async (version) => {
      const res = await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/${version}/openapi.json`);

      return await res.json();
    }),
  );

  expect(v1.servers).toEqual([{ url: `${NEXT_PUBLIC_WEBAPP_URL()}/api/v1` }]);
  expect(v2.servers).toEqual([{ url: `${NEXT_PUBLIC_WEBAPP_URL()}/api/v2` }]);
  expect(v1.paths['/envelope/create']).toBeDefined();
  expect(v1.paths).toEqual(v2.paths);

  // The old API is served first under these, so a route of ours there would never be reached.
  const taken = Object.keys(v1.paths).filter((path) => /^\/(documents|templates|zapier|me|openapi)(\/|$)/.test(path));

  expect(taken).toEqual([]);
});

test('[API_REFERENCE]: the public v1 reference leaves out admin endpoints, the admin one has them', async ({
  request,
}) => {
  const publicRes = await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/v1/openapi.json`);
  const adminRes = await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/v1/admin/openapi.json`);

  const publicDocument = await publicRes.json();
  const adminDocument = await adminRes.json();

  const publicPaths = Object.keys(publicDocument.paths);
  const adminPaths = Object.keys(adminDocument.paths).filter((path) => path.startsWith('/admin/'));

  expect(adminPaths.length).toBeGreaterThan(30);
  expect(publicPaths.filter((path) => path.startsWith('/admin'))).toEqual([]);
  expect(publicPaths.length + adminPaths.length).toBe(Object.keys(adminDocument.paths).length);
  expect(publicDocument.info.description).not.toContain('instance');

  const references = JSON.stringify(publicDocument).match(/#\/components\/schemas\/\w+/g) ?? [];

  for (const reference of references) {
    expect(Object.keys(publicDocument.components.schemas)).toContain(reference.split('/').at(-1));
  }
});
