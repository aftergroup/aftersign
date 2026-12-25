import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteAdminTeamMemberMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/team/member/delete',
    summary: 'Remove team member',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Teams'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteAdminTeamMemberRequestSchema = z.object({
  teamId: z.number().min(1),
  memberId: z.string().min(1),
});

export const ZDeleteAdminTeamMemberResponseSchema = ZSuccessResponseSchema;

export type TDeleteAdminTeamMemberRequest = z.infer<typeof ZDeleteAdminTeamMemberRequestSchema>;
export type TDeleteAdminTeamMemberResponse = z.infer<typeof ZDeleteAdminTeamMemberResponseSchema>;
