import { ZFindResultResponse, ZFindSearchParamsSchema } from '@documenso/lib/types/search-params';
import { TeamGroupSchema } from '@documenso/prisma/generated/zod/modelSchema/TeamGroupSchema';
import { OrganisationGroupType, OrganisationMemberRole } from '@prisma/client';
import { z } from 'zod';
import { zQueryArray } from '../../utils/zod-query';
import type { TrpcRouteMeta } from '../trpc';

export const findTeamGroupsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/team/{teamId}/group',
    summary: 'Find team groups',
    description: 'Search the organisation groups that have access to the team. Needs a token with team access.',
    tags: ['Team Group'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZFindTeamGroupsRequestSchema = ZFindSearchParamsSchema.extend({
  teamId: z.number(),
  teamGroupId: z.string().optional(),
  organisationRoles: zQueryArray(z.nativeEnum(OrganisationMemberRole)),
  types: zQueryArray(z.nativeEnum(OrganisationGroupType)),
});

export const ZFindTeamGroupsResponseSchema = ZFindResultResponse.extend({
  data: TeamGroupSchema.pick({
    teamRole: true,
    id: true,
    teamId: true,
  })
    .extend({
      name: z.string(),
      organisationGroupId: z.string(),
      organisationGroupType: z.nativeEnum(OrganisationGroupType),
      members: z
        .object({
          id: z.string(),
          userId: z.number(),
          name: z.string(),
          email: z.string(),
          avatarImageId: z.string().nullable(),
        })
        .array(),
    })
    .array(),
});

export type TFindTeamGroupsResponse = z.infer<typeof ZFindTeamGroupsResponseSchema>;
