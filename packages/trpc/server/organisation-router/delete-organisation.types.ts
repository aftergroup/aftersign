import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteOrganisationMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/delete',
    summary: 'Delete organisation',
    description:
      'Permanently delete the organisation with its teams. An organisation with a subscription cannot be deleted here. Needs a token with organisation access.',
    tags: ['Organisation'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZDeleteOrganisationRequestSchema = z.object({
  organisationId: z.string(),
});

export const ZDeleteOrganisationResponseSchema = ZSuccessResponseSchema;
