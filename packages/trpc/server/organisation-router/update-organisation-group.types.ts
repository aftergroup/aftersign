import { ZNameSchema } from '@documenso/lib/types/name';
import { OrganisationMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateOrganisationGroupMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/group/update',
    summary: 'Update organisation group',
    description:
      'Change the name, role or members of a group. `memberIds` replaces the whole list, so an empty list removes everyone. Leave it out to keep the members. Needs a token with organisation access.',
    tags: ['Organisation Group'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'organisationGroup',
  },
};

export const ZUpdateOrganisationGroupRequestSchema = z.object({
  id: z.string(),
  name: ZNameSchema.nullable().optional(),
  organisationRole: z.nativeEnum(OrganisationMemberRole).optional(),
  memberIds: z.array(z.string()).optional(),
});

export const ZUpdateOrganisationGroupResponseSchema = ZSuccessResponseSchema;

export type TUpdateOrganisationGroupRequest = z.infer<typeof ZUpdateOrganisationGroupRequestSchema>;
