import { sendAccessRequest, ZAccessRequestSchema } from '@documenso/lib/server-only/aftersign/request-access';
import { aftersignAccessRequestRateLimit } from '@documenso/lib/server-only/rate-limit/rate-limits';
import { getIpAddress } from '@documenso/lib/universal/get-ip-address';
import { logger } from '@documenso/lib/utils/logger';
import type { ActionFunctionArgs } from 'react-router';

// Aftersign: the request-access form (front page, refused sign-in, refused sign-up) posts here.
export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== 'POST') {
    return Response.json({ ok: false, error: 'METHOD_NOT_ALLOWED' }, { status: 405 });
  }

  const formData = await request.formData();

  // Bots fill every field; people never see this one.
  if (String(formData.get('website') ?? '') !== '') {
    return Response.json({ ok: true });
  }

  const parsed = ZAccessRequestSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return Response.json({ ok: false, error: 'INVALID_REQUEST' }, { status: 400 });
  }

  let ipAddress: string | null = null;

  try {
    ipAddress = getIpAddress(request);
  } catch {
    ipAddress = null;
  }

  const limit = await aftersignAccessRequestRateLimit.check({ ip: ipAddress ?? 'unknown' });

  if (limit.isLimited) {
    return Response.json({ ok: false, error: 'TOO_MANY_REQUESTS' }, { status: 429 });
  }

  try {
    await sendAccessRequest({ ...parsed.data, ipAddress });
  } catch (err) {
    logger.error({ event: 'aftersign.request_access.send_failed', error: err });

    return Response.json({ ok: false, error: 'SEND_FAILED' }, { status: 502 });
  }

  return Response.json({ ok: true });
};
