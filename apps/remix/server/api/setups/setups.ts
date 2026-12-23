import { createHash, timingSafeEqual } from 'node:crypto';
import { AppError } from '@documenso/lib/errors/app-error';
import { applyCustomerSetup, ZCustomerSetupSchema } from '@documenso/lib/server-only/aftersign/customer-setup';
import { env } from '@documenso/lib/utils/env';
import { Hono } from 'hono';

import type { HonoEnv } from '../../router';

const digest = (value: string) => createHash('sha256').update(value).digest();

const hasKey = (authorization: string | undefined, key: string) => {
  return timingSafeEqual(digest(authorization ?? ''), digest(`Bearer ${key}`));
};

/**
 * Called by the customer portal after a purchase, a change of seats, or a stop. Without a key in
 * MAO_SETUP_KEY the call does not exist.
 */
export const setupsRoute = new Hono<HonoEnv>().put('/:id', async (c) => {
  const key = env('MAO_SETUP_KEY');

  if (!key) {
    return c.json({ error: 'Not found' }, 404);
  }

  if (!hasKey(c.req.header('authorization'), key)) {
    return c.json({ error: 'Wrong key' }, 401);
  }

  const id = Number(c.req.param('id'));

  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    return c.json({ error: 'The setup id is a whole number' }, 400);
  }

  const body = ZCustomerSetupSchema.safeParse(await c.req.json().catch(() => null));

  if (!body.success) {
    const { path, message } = body.error.issues[0];

    return c.json({ error: `${path.join('.') || 'body'}: ${message}` }, 400);
  }

  try {
    return c.json(await applyCustomerSetup(id, body.data));
  } catch (err) {
    c.get('logger').error({ event: 'aftersign.setup.failed', setupId: id, error: err });

    if (err instanceof AppError && (err.statusCode === 400 || err.statusCode === 409)) {
      return c.json({ error: err.message }, err.statusCode);
    }

    return c.json({ error: 'The setup did not finish. Send it again.' }, 500);
  }
});
