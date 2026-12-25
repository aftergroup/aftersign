import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteTeamGroupMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/group/delete',
    summary: 'Remove team group',
    description: 'Take away the access of a group to the team. Needs a token with team access.',
    tags: ['Team Group'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZDeleteTeamGroupRequestSchema = z.object({
  teamId: z.number(),
  teamGroupId: z.string(),
});

export const ZDeleteTeamGroupResponseSchema = ZSuccessResponseSchema;
