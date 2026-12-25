import { SITE_SETTINGS_EMAIL_BLOCKLIST_ID } from '@documenso/lib/server-only/site-settings/schemas/email-blocklist';
import { upsertSiteSetting } from '@documenso/lib/server-only/site-settings/upsert-site-setting';

import { ZGenericSuccessResponse } from '../../schema';
import { adminProcedure } from '../../trpc';
import {
  updateEmailBlocklistMeta,
  ZUpdateEmailBlocklistRequestSchema,
  ZUpdateEmailBlocklistResponseSchema,
} from './update-email-blocklist.types';

export const updateEmailBlocklistRoute = adminProcedure
  .meta(updateEmailBlocklistMeta)
  .input(ZUpdateEmailBlocklistRequestSchema)
  .output(ZUpdateEmailBlocklistResponseSchema)
  .mutation(async ({ ctx, input }) => {
    const { enabled, data } = input;

    ctx.logger.info({
      input: {
        enabled,
      },
    });

    await upsertSiteSetting({
      id: SITE_SETTINGS_EMAIL_BLOCKLIST_ID,
      enabled,
      data,
      userId: ctx.user.id,
    });

    return ZGenericSuccessResponse;
  });
