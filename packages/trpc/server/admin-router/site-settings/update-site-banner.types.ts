import { ZSiteSettingsBannerSchema } from '@documenso/lib/server-only/site-settings/schemas/banner';
import type { z } from 'zod';

import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const updateSiteBannerMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/site-setting/banner/update',
    summary: 'Update banner',
    description:
      'The message shown at the top of every page. Send all of it, because it replaces the stored one. Needs a token with admin access.',
    tags: ['Admin: Site'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateSiteBannerRequestSchema = ZSiteSettingsBannerSchema.omit({
  id: true,
}).extend({
  // Required, unlike in the stored setting, or switching the banner on would empty it.
  data: ZSiteSettingsBannerSchema.shape.data.removeDefault().unwrap(),
});

export const ZUpdateSiteBannerResponseSchema = ZSuccessResponseSchema;

export type TUpdateSiteBannerRequest = z.infer<typeof ZUpdateSiteBannerRequestSchema>;
export type TUpdateSiteBannerResponse = z.infer<typeof ZUpdateSiteBannerResponseSchema>;
