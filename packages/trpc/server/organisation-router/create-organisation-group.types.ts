import { ZNameSchema } from '@documenso/lib/types/name';
import { OrganisationMemberRole } from '@prisma/client';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const createOrganisationGroupMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/group/create',
    summary: 'Create organisation group',
    description: 'Create a group of members with a role in the organisation. Needs a token with organisation access.',
    tags: ['Organisation Group'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZCreateOrganisationGroupRequestSchema = z.object({
  organisationId: z.string(),
  organisationRole: z.nativeEnum(OrganisationMemberRole),
  name: ZNameSchema,
  memberIds: z.array(z.string()),
});

export const ZCreateOrganisationGroupResponseSchema = z.object({
  id: z.string(),
});
