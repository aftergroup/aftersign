import { OrganisationMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateOrganisationMemberMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/member/update',
    summary: 'Update organisation member',
    description: 'Change the role of a member. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZUpdateOrganisationMemberRequestSchema = z.object({
  organisationId: z.string(),
  organisationMemberId: z.string(),
  data: z.object({
    role: z.nativeEnum(OrganisationMemberRole),
  }),
});

export const ZUpdateOrganisationMemberResponseSchema = ZSuccessResponseSchema;
