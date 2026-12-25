import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const resetOrganisationMonthlyStatMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation-stats/reset',
    summary: 'Reset organisation usage',
    description: 'Set one counter of the current month back to zero. Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZResetOrganisationMonthlyStatRequestSchema = z.object({
  organisationId: z.string(),
  counter: z.enum(['document', 'email', 'api']),
});

export const ZResetOrganisationMonthlyStatResponseSchema = ZSuccessResponseSchema;

export type TResetOrganisationMonthlyStatRequest = z.infer<typeof ZResetOrganisationMonthlyStatRequestSchema>;
