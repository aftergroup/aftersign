import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { hashString } from '@documenso/lib/server-only/auth/hash';
import { createApiToken } from '@documenso/lib/server-only/public-api/create-api-token';
import { API_REQUESTS_PER_MINUTE } from '@documenso/lib/server-only/rate-limit/rate-limits';
import { prisma } from '@documenso/prisma';
import { seedUser } from '@documenso/prisma/seed/users';
import { type APIRequestContext, expect, test } from '@playwright/test';

test.skip(process.env.DANGEROUS_BYPASS_RATE_LIMITS === 'true', 'Test skipped because bypass rate limits is enabled.');

const LIST_URLS = {
  v1: `${NEXT_PUBLIC_WEBAPP_URL()}/api/v1/documents`,
  v2: `${NEXT_PUBLIC_WEBAPP_URL()}/api/v2/envelope`,
};

const seedTokens = async () => {
  const { user, team } = await seedUser();

  const create = async (tokenName: string) => {
    const { token } = await createApiToken({ userId: user.id, teamId: team.id, tokenName, expiresIn: null });

    return token;
  };

  return [await create('first'), await create('second')];
};

const list = async (request: APIRequestContext, version: keyof typeof LIST_URLS, authorization: string) =>
  request.get(LIST_URLS[version], { headers: { Authorization: authorization } });

for (const version of ['v1', 'v2'] as const) {
  test(`[API_RATE_LIMIT]: ${version} stops a token at its limit and leaves other tokens alone`, async ({ request }) => {
    // Counters belong to a clock minute, so don't start in the last seconds of one.
    const secondsLeft = 60 - (Math.floor(Date.now() / 1000) % 60);

    if (secondsLeft < 15) {
      await new Promise((resolve) => setTimeout(resolve, secondsLeft * 1000));
    }

    const [token, otherToken] = await seedTokens();

    const first = await list(request, version, `Bearer ${token}`);

    expect(first.status()).toBe(200);
    expect(first.headers()['x-ratelimit-limit']).toBe(String(API_REQUESTS_PER_MINUTE));
    expect(first.headers()['x-ratelimit-remaining']).toBe(String(API_REQUESTS_PER_MINUTE - 1));

    // Stored hashed, and the rest of the minute is used up here instead of with 600 requests.
    const { count } = await prisma.rateLimit.updateMany({
      where: { key: `id:${hashString(token)}`, action: `api.${version}` },
      data: { count: API_REQUESTS_PER_MINUTE },
    });

    expect(count).toBe(1);

    // The same token without `Bearer` is still the same token.
    for (const authorization of [`Bearer ${token}`, token]) {
      const limited = await list(request, version, authorization);

      expect(limited.status()).toBe(429);
      expect(Number(limited.headers()['retry-after'])).toBeGreaterThan(0);
    }

    const other = await list(request, version, `Bearer ${otherToken}`);

    expect(other.status()).toBe(200);
  });

  test(`[API_RATE_LIMIT]: the ${version} reference states the limit`, async ({ request }) => {
    const res = await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/${version}/openapi.json`);
    const document = await res.json();

    expect(document.info.description).toContain(`${API_REQUESTS_PER_MINUTE} requests a minute`);
  });
}
