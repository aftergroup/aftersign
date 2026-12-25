import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const promoteMemberToOwnerMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation/member/promote-to-owner',
    summary: 'Make member the owner',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZPromoteMemberToOwnerRequestSchema = z.object({
  organisationId: z.string().min(1),
  userId: z.number().min(1),
});

export const ZPromoteMemberToOwnerResponseSchema = ZSuccessResponseSchema;

export type TPromoteMemberToOwnerRequest = z.infer<typeof ZPromoteMemberToOwnerRequestSchema>;
export type TPromoteMemberToOwnerResponse = z.infer<typeof ZPromoteMemberToOwnerResponseSchema>;
