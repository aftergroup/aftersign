import { TeamMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateTeamGroupMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/group/update',
    summary: 'Update team group',
    description: 'Change the role a group has in the team. Needs a token with team access.',
    tags: ['Team Group'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'teamGroup',
  },
};

export const ZUpdateTeamGroupRequestSchema = z.object({
  id: z.string(),
  data: z.object({
    teamRole: z.nativeEnum(TeamMemberRole),
  }),
});

export const ZUpdateTeamGroupResponseSchema = ZSuccessResponseSchema;

export type TUpdateTeamGroupRequest = z.infer<typeof ZUpdateTeamGroupRequestSchema>;
