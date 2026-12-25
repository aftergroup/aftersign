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
