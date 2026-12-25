import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';
import { ZCreateSubscriptionClaimRequestSchema } from './create-subscription-claim.types';

export const updateSubscriptionClaimMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/plan/update',
    summary: 'Update plan',
    description:
      'Change a plan. Organisations that already use it get the new features. Needs a token with admin access.',
    tags: ['Admin: Plans'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateSubscriptionClaimRequestSchema = z.object({
  id: z.string(),
  data: ZCreateSubscriptionClaimRequestSchema,
  // When enabled, the claim's email transport is propagated to all organisations
  // currently using this claim.
  backportEmailTransport: z.boolean().default(false),
});

export const ZUpdateSubscriptionClaimResponseSchema = ZSuccessResponseSchema;

export type TUpdateSubscriptionClaimRequest = z.infer<typeof ZUpdateSubscriptionClaimRequestSchema>;
