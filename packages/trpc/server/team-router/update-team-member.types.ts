import { TeamMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateTeamMemberMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/member/update',
    summary: 'Update team member',
    description: 'Change the role of a team member. Needs a token with team access.',
    tags: ['Team Member'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZUpdateTeamMemberRequestSchema = z.object({
  teamId: z.number(),
  memberId: z.string(),
  data: z.object({
    role: z.nativeEnum(TeamMemberRole),
  }),
});

export const ZUpdateTeamMemberResponseSchema = ZSuccessResponseSchema;
