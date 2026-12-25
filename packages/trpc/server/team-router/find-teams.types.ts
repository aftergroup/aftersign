import { ZFindResultResponse, ZFindSearchParamsSchema } from '@documenso/lib/types/search-params';
import TeamSchema from '@documenso/prisma/generated/zod/modelSchema/TeamSchema';
import { TeamMemberRole } from '@prisma/client';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const findTeamsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/organisation/{organisationId}/team',
    summary: 'Find teams',
    description:
      'Search the teams of the organisation that the token user belongs to. Needs a token with organisation access.',
    tags: ['Team'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZFindTeamsRequestSchema = ZFindSearchParamsSchema.extend({
  organisationId: z.string(),
});

export const ZFindTeamsResponseSchema = ZFindResultResponse.extend({
  data: TeamSchema.pick({
    id: true,
    name: true,
    url: true,
    createdAt: true,
    avatarImageId: true,
    organisationId: true,
  })
    .extend({
      currentTeamRole: z.nativeEnum(TeamMemberRole),
    })
    .array(),
});

export type TFindTeamsResponse = z.infer<typeof ZFindTeamsResponseSchema>;
