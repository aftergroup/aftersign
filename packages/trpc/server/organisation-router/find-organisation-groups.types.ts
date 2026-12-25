import { ZFindResultResponse, ZFindSearchParamsSchema } from '@documenso/lib/types/search-params';
import { OrganisationGroupSchema } from '@documenso/prisma/generated/zod/modelSchema/OrganisationGroupSchema';
import { OrganisationGroupType, OrganisationMemberRole, TeamMemberRole } from '@prisma/client';
import { z } from 'zod';
import { zQueryArray } from '../../utils/zod-query';
import type { TrpcRouteMeta } from '../trpc';

export const findOrganisationGroupsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/organisation/{organisationId}/group',
    summary: 'Find organisation groups',
    description:
      'Search the groups of the organisation, with their members and teams. Needs a token with organisation access.',
    tags: ['Organisation Group'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZFindOrganisationGroupsRequestSchema = ZFindSearchParamsSchema.extend({
  organisationId: z.string(),
  organisationGroupId: z.string().optional(),
  organisationRoles: zQueryArray(z.nativeEnum(OrganisationMemberRole)),
  types: zQueryArray(z.nativeEnum(OrganisationGroupType)),
  /**
   * Exclude organisation groups that are already attached to the given team.
   * Useful for "add groups to team" pickers so that groups already on the
   * team don't appear in the dropdown.
   */
  excludeTeamId: z.number().optional(),
});

export const ZFindOrganisationGroupsResponseSchema = ZFindResultResponse.extend({
  data: OrganisationGroupSchema.pick({
    type: true,
    organisationRole: true,
    id: true,
    name: true,
    organisationId: true,
  })
    .extend({
      members: z
        .object({
          id: z.string(),
          userId: z.number(),
          name: z.string(),
          email: z.string(),
          avatarImageId: z.string().nullable(),
        })
        .array(),
      teams: z
        .object({
          id: z.number(),
          name: z.string(),
          teamGroupId: z.string(),
          teamRole: z.nativeEnum(TeamMemberRole),
        })
        .array(),
    })
    .array(),
});

export type TFindOrganisationGroupsResponse = z.infer<typeof ZFindOrganisationGroupsResponseSchema>;
