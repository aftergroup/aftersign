import { TeamMemberRole } from '@documenso/prisma/generated/types';
import OrganisationGlobalSettingsSchema from '@documenso/prisma/generated/zod/modelSchema/OrganisationGlobalSettingsSchema';
import TeamGlobalSettingsSchema from '@documenso/prisma/generated/zod/modelSchema/TeamGlobalSettingsSchema';
import TeamSchema from '@documenso/prisma/generated/zod/modelSchema/TeamSchema';
import { z } from 'zod';
import { zQueryValue } from '../../utils/zod-query';
import type { TrpcRouteMeta } from '../trpc';

export const getTeamMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/team/{teamReference}',
    summary: 'Get team',
    description: 'The team with its own and inherited settings, by ID or URL. Needs a token with team access.',
    tags: ['Team'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZGetTeamRequestSchema = z.object({
  teamReference: zQueryValue(z.union([z.string(), z.number()])).describe('The ID or URL of the team.'),
});

export const ZGetTeamResponseSchema = TeamSchema.pick({
  id: true,
  name: true,
  url: true,
  createdAt: true,
  avatarImageId: true,
  organisationId: true,
}).extend({
  currentTeamRole: z.nativeEnum(TeamMemberRole),
  teamSettings: TeamGlobalSettingsSchema.omit({
    id: true,
  }),
  derivedSettings: OrganisationGlobalSettingsSchema.omit({
    id: true,
  }),
});

export type TGetTeamResponse = z.infer<typeof ZGetTeamResponseSchema>;
