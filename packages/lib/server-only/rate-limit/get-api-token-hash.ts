import type { Context } from 'hono';

import { hashString } from '../auth/hash';

/**
 * Identifies the API token of a request for rate limiting. Hashed, because the identifier is stored and logged.
 */
export const getApiTokenHash = (c: Pick<Context, 'req'>): string | undefined => {
  // The same reading as where the token is verified, so `Bearer <token>` and `<token>` share one counter.
  const [token] = (c.req.header('authorization') ?? '').split('Bearer ').filter((s) => s.length > 0);

  return token ? hashString(token) : undefined;
};
