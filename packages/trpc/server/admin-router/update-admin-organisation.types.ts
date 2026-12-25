import { ZNameSchema } from '@documenso/lib/types/name';
import { z } from 'zod';

import { ZTeamUrlSchema } from '../team-router/schema';
import type { TrpcRouteMeta } from '../trpc';
import { ZCreateSubscriptionClaimRequestSchema } from './create-subscription-claim.types';

export const updateAdminOrganisationMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation/update',
    summary: 'Update organisation',
    description: 'Change the name, URL or plan limits of any organisation. Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateAdminOrganisationRequestSchema = z.object({
  organisationId: z.string(),
  data: z.object({
    name: ZNameSchema.optional(),
    url: ZTeamUrlSchema.optional(),
    claims: ZCreateSubscriptionClaimRequestSchema.pick({
      teamCount: true,
      memberCount: true,
      envelopeItemCount: true,
      recipientCount: true,
      envelopeContentCount: true,
      envelopeContentImageCount: true,
      flags: true,
      documentRateLimits: true,
      documentQuota: true,
      emailRateLimits: true,
      emailQuota: true,
      apiRateLimits: true,
      apiQuota: true,
      emailTransportId: true,
    }).optional(),
    customerId: z.string().optional(),
    originalSubscriptionClaimId: z.string().optional(),
  }),
  notifyOrganisation: z.boolean().optional(),
});

export const ZUpdateAdminOrganisationResponseSchema = z.object({
  isNotificationSent: z.boolean(),
});

export type TUpdateAdminOrganisationRequest = z.infer<typeof ZUpdateAdminOrganisationRequestSchema>;
