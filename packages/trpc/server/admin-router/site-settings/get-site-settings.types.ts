import { ZSiteSettingsBannerSchema } from '@documenso/lib/server-only/site-settings/schemas/banner';
import { SITE_SETTINGS_EMAIL_BLOCKLIST_ID } from '@documenso/lib/server-only/site-settings/schemas/email-blocklist';
import { ZSiteSettingsTelemetrySchema } from '@documenso/lib/server-only/site-settings/schemas/telemetry';
import { z } from 'zod';

import type { TrpcRouteMeta } from '../../trpc';

export const getSiteSettingsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/admin/site-setting',
    summary: 'List site settings',
    description:
      'The banner, the blocked email domains and the other instance settings that were ever saved. Needs a token with admin access.',
    tags: ['Admin: Site'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZGetSiteSettingsRequestSchema = z.void();

export const ZGetSiteSettingsResponseSchema = z.array(
  z.union([
    ZSiteSettingsBannerSchema,
    z.object({
      id: z.literal(SITE_SETTINGS_EMAIL_BLOCKLIST_ID),
      enabled: z.boolean(),
      data: z.object({
        domains: z.array(z.string()),
      }),
    }),
    ZSiteSettingsTelemetrySchema,
  ]),
);

export type TGetSiteSettingsResponse = z.infer<typeof ZGetSiteSettingsResponseSchema>;
