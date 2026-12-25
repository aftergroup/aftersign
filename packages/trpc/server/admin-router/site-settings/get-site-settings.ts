import { getSiteSettings } from '@documenso/lib/server-only/site-settings/get-site-settings';

import { adminProcedure } from '../../trpc';
import {
  getSiteSettingsMeta,
  ZGetSiteSettingsRequestSchema,
  ZGetSiteSettingsResponseSchema,
} from './get-site-settings.types';

export const getSiteSettingsRoute = adminProcedure
  .meta(getSiteSettingsMeta)
  .input(ZGetSiteSettingsRequestSchema)
  .output(ZGetSiteSettingsResponseSchema)
  .query(async () => {
    return await getSiteSettings();
  });
