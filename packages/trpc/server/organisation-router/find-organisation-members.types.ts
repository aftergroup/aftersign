import { ZFindResultResponse, ZFindSearchParamsSchema } from '@documenso/lib/types/search-params';
import OrganisationMemberRoleSchema from '@documenso/prisma/generated/zod/inputTypeSchemas/OrganisationMemberRoleSchema';
import OrganisationGroupSchema from '@documenso/prisma/generated/zod/modelSchema/OrganisationGroupSchema';
import { OrganisationMemberSchema } from '@documenso/prisma/generated/zod/modelSchema/OrganisationMemberSchema';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const findOrganisationMembersMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/organisation/{organisationId}/member',
    summary: 'Find organisation members',
    description: 'Search the people in the organisation. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZFindOrganisationMembersRequestSchema = ZFindSearchParamsSchema.extend({
  organisationId: z.string(),
  /**
   * Exclude organisation members who are already members of the given team.
   * Useful for "add members to team" pickers so that members already on the
   * team don't appear in the dropdown.
   */
  excludeTeamId: z.number().optional(),
});

export const ZFindOrganisationMembersResponseSchema = ZFindResultResponse.extend({
  data: OrganisationMemberSchema.pick({
    id: true,
    createdAt: true,
    userId: true,
  })
    .extend({
      email: z.string(),
      name: z.string(),
      avatarImageId: z.string().nullable(),
      currentOrganisationRole: OrganisationMemberRoleSchema,
      groups: z.array(
        OrganisationGroupSchema.pick({
          id: true,
          organisationRole: true,
          type: true,
        }),
      ),
    })
    .array(),
});

export type TFindOrganisationMembersResponse = z.infer<typeof ZFindOrganisationMembersResponseSchema>;
