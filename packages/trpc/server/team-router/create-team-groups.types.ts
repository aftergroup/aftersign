import { TeamMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const createTeamGroupsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/group/create-many',
    summary: 'Add team groups',
    description: 'Give organisation groups access to the team. Needs a token with team access.',
    tags: ['Team Group'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZCreateTeamGroupsRequestSchema = z.object({
  teamId: z.number(),
  groups: z.array(
    z.object({
      teamRole: z.nativeEnum(TeamMemberRole).describe('The team role to assign to the group'),
      organisationGroupId: z
        .string()
        .describe(
          'The ID of the organisation group to create the team group from. Members from the organisation group will be assigned automatically to this team group.',
        ),
    }),
  ),
});

export const ZCreateTeamGroupsResponseSchema = ZSuccessResponseSchema;
