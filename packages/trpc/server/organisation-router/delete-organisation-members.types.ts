import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteOrganisationMembersMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/member/delete-many',
    summary: 'Remove organisation members',
    description:
      'Remove several members. Their documents go to the owner of the organisation. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZDeleteOrganisationMembersRequestSchema = z.object({
  organisationId: z.string(),
  organisationMemberIds: z.array(z.string()).refine((items) => new Set(items).size === items.length, {
    message: 'Organisation member ids must be unique, no duplicate values allowed',
  }),
});

export const ZDeleteOrganisationMembersResponseSchema = ZSuccessResponseSchema;
