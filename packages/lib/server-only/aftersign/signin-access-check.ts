import { env } from '../../utils/env';
import { logger } from '../../utils/logger';

const TIMEOUT_MS = 5_000;

/**
 * AfterSign: asks aftersign-bridge whether this email may use AfterSign (Baserow DB 212 Users table).
 * Off when NEXT_PRIVATE_SIGNIN_ACCESS_URL is unset. Fails closed: a bridge outage blocks new sign-ins
 * rather than letting anyone with an After account in.
 */
export const isAllowedBySigninAccessCheck = async (email: string): Promise<boolean> => {
  const url = env('NEXT_PRIVATE_SIGNIN_ACCESS_URL');

  if (!url) {
    return true;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AfterSign-Key': env('NEXT_PRIVATE_SIGNIN_ACCESS_KEY') ?? '',
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      logger.warn({ event: 'aftersign.signin_access_check.http_error', status: response.status });

      return false;
    }

    const body = await response.json();

    return body?.allowed === true;
  } catch (err) {
    logger.error({ event: 'aftersign.signin_access_check.failed', error: err });

    return false;
  }
};
