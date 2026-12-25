import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const getOrganisationQuotaFlagsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/organisation/{organisationId}/quota',
    summary: 'Get organisation quotas',
    description:
      'Whether the monthly document, email and API quotas are used up or close to it. Needs a token with organisation access.',
    tags: ['Organisation'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZGetOrganisationQuotaFlagsRequestSchema = z.object({
  organisationId: z.string().describe('The ID of the organisation.'),
});

/**
 * Booleans only. Raw usage counts and quota caps are intentionally never
 * surfaced to the client.
 */
export const ZGetOrganisationQuotaFlagsResponseSchema = z.object({
  isDocumentQuotaExceeded: z.boolean(),
  isEmailQuotaExceeded: z.boolean(),
  isApiQuotaExceeded: z.boolean(),
  isDocumentQuotaNearing: z.boolean(),
  isEmailQuotaNearing: z.boolean(),
  isApiQuotaNearing: z.boolean(),
});

export type TGetOrganisationQuotaFlagsResponse = z.infer<typeof ZGetOrganisationQuotaFlagsResponseSchema>;
