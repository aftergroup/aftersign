import {
  ZBlocklistDomainsSchema,
  ZSiteSettingsEmailBlocklistSchema,
} from '@documenso/lib/server-only/site-settings/schemas/email-blocklist';
import { z } from 'zod';

import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const updateEmailBlocklistMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/site-setting/email-blocklist/update',
    summary: 'Update blocked email domains',
    description:
      'Email domains that cannot sign up. The list replaces the stored one. Needs a token with admin access.',
    tags: ['Admin: Site'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateEmailBlocklistRequestSchema = ZSiteSettingsEmailBlocklistSchema.omit({
  id: true,
}).extend({
  // Required, unlike in the stored setting, or switching the list on would empty it.
  data: z.object({
    domains: ZBlocklistDomainsSchema,
  }),
});

export const ZUpdateEmailBlocklistResponseSchema = ZSuccessResponseSchema;

export type TUpdateEmailBlocklistRequest = z.infer<typeof ZUpdateEmailBlocklistRequestSchema>;
export type TUpdateEmailBlocklistResponse = z.infer<typeof ZUpdateEmailBlocklistResponseSchema>;
