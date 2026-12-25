import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteOrganisationGroupMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/group/delete',
    summary: 'Delete organisation group',
    description: 'Delete a group. Its members stay in the organisation. Needs a token with organisation access.',
    tags: ['Organisation Group'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZDeleteOrganisationGroupRequestSchema = z.object({
  organisationId: z.string(),
  groupId: z.string(),
});

export const ZDeleteOrganisationGroupResponseSchema = ZSuccessResponseSchema;
