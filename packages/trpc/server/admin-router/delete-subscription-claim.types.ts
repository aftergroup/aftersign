import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteSubscriptionClaimMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/plan/delete',
    summary: 'Delete plan',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Plans'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteSubscriptionClaimRequestSchema = z.object({
  id: z.string().cuid(),
});

export const ZDeleteSubscriptionClaimResponseSchema = ZSuccessResponseSchema;

export type TDeleteSubscriptionClaimRequest = z.infer<typeof ZDeleteSubscriptionClaimRequestSchema>;
