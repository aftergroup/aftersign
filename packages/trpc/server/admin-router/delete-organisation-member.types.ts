import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteAdminOrganisationMemberMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation/member/delete',
    summary: 'Remove member',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteAdminOrganisationMemberRequestSchema = z.object({
  organisationId: z.string().min(1),
  organisationMemberId: z.string().min(1),
});

export const ZDeleteAdminOrganisationMemberResponseSchema = ZSuccessResponseSchema;

export type TDeleteAdminOrganisationMemberRequest = z.infer<typeof ZDeleteAdminOrganisationMemberRequestSchema>;
export type TDeleteAdminOrganisationMemberResponse = z.infer<typeof ZDeleteAdminOrganisationMemberResponseSchema>;
