import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteOrganisationMemberMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/member/delete',
    summary: 'Remove organisation member',
    description:
      'Remove one member. Their documents go to the owner of the organisation. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZDeleteOrganisationMemberRequestSchema = z.object({
  organisationId: z.string(),
  organisationMemberId: z.string(),
});

export const ZDeleteOrganisationMemberResponseSchema = ZSuccessResponseSchema;
