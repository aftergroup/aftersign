import { ZNameSchema } from '@documenso/lib/types/name';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const createAdminOrganisationMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation/create',
    summary: 'Create organisation',
    description: 'Create an organisation for an existing user. Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZCreateAdminOrganisationRequestSchema = z.object({
  ownerUserId: z.number(),
  data: z.object({
    name: ZNameSchema,
  }),
});

export const ZCreateAdminOrganisationResponseSchema = z.object({
  organisationId: z.string(),
});

export type TCreateAdminOrganisationRequest = z.infer<typeof ZCreateAdminOrganisationRequestSchema>;
