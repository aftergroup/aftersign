import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteTeamMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/delete',
    summary: 'Delete team',
    description:
      'Permanently delete a team. Its documents move to `transferTeamId` if it is given. Needs a token with organisation access.',
    tags: ['Team'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZDeleteTeamRequestSchema = z.object({
  teamId: z.number(),
  transferTeamId: z.number().optional(),
});

export const ZDeleteTeamResponseSchema = ZSuccessResponseSchema;
