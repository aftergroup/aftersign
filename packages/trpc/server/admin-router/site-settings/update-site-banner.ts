import { SITE_SETTINGS_BANNER_ID } from '@documenso/lib/server-only/site-settings/schemas/banner';
import { upsertSiteSetting } from '@documenso/lib/server-only/site-settings/upsert-site-setting';

import { ZGenericSuccessResponse } from '../../schema';
import { adminProcedure } from '../../trpc';
import {
  updateSiteBannerMeta,
  ZUpdateSiteBannerRequestSchema,
  ZUpdateSiteBannerResponseSchema,
} from './update-site-banner.types';

export const updateSiteBannerRoute = adminProcedure
  .meta(updateSiteBannerMeta)
  .input(ZUpdateSiteBannerRequestSchema)
  .output(ZUpdateSiteBannerResponseSchema)
  .mutation(async ({ ctx, input }) => {
    const { enabled, data } = input;

    ctx.logger.info({
      input: {
        enabled,
      },
    });

    await upsertSiteSetting({
      id: SITE_SETTINGS_BANNER_ID,
      enabled,
      data,
      userId: ctx.user.id,
    });

    return ZGenericSuccessResponse;
  });
