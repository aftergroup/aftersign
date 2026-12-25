import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import { ZTeamUrlSchema } from '../team-router/schema';
import type { TrpcRouteMeta } from '../trpc';
import { ZCreateOrganisationRequestSchema } from './create-organisation.types';

export const updateOrganisationMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/update',
    summary: 'Update organisation',
    description: 'Change the name and URL of the organisation. Needs a token with organisation access.',
    tags: ['Organisation'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZUpdateOrganisationRequestSchema = z.object({
  data: ZCreateOrganisationRequestSchema.pick({
    name: true,
  }).extend({
    url: ZTeamUrlSchema,
  }),
  organisationId: z.string(),
});

export const ZUpdateOrganisationResponseSchema = ZSuccessResponseSchema;
