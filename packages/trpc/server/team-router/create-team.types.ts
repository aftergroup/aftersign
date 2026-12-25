import { ZNameSchema } from '@documenso/lib/types/name';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';
import { ZTeamUrlSchema } from './schema';

export const createTeamMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/create',
    summary: 'Create team',
    description: 'Create a team in the organisation. Needs a token with organisation access.',
    tags: ['Team'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZCreateTeamRequestSchema = z.object({
  organisationId: z.string(),
  teamName: ZNameSchema,
  teamUrl: ZTeamUrlSchema,
  inheritMembers: z
    .boolean()
    .describe(
      'Whether to automatically assign all current and future organisation members to the new team. Defaults to true.',
    ),
});

export const ZCreateTeamResponseSchema = z.object({
  teamId: z.number(),
});

export type TCreateTeamRequest = z.infer<typeof ZCreateTeamRequestSchema>;
