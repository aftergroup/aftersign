import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteTeamMemberMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/member/delete',
    summary: 'Remove team member',
    description: 'Remove a member from the team. They stay in the organisation. Needs a token with team access.',
    tags: ['Team Member'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZDeleteTeamMemberRequestSchema = z.object({
  teamId: z.number().describe('The ID of the team to remove the member from.'),
  memberId: z.string().describe('The ID of the member to remove from the team.'),
});

export const ZDeleteTeamMemberResponseSchema = ZSuccessResponseSchema;
