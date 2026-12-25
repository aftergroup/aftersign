import { ZNameSchema } from '@documenso/lib/types/name';
import { ApiTokenScopeSchema } from '@documenso/prisma/generated/zod/inputTypeSchemas/ApiTokenScopeSchema';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const createApiTokenMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/token/create',
    summary: 'Create API token',
    description:
      'Create an API token for a team. It cannot reach further or live longer than the token that creates it, and is only shown in this response. Needs a token with team access.',
    tags: ['API Token'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZCreateApiTokenRequestSchema = z.object({
  teamId: z.number(),
  tokenName: ZNameSchema,
  expirationDate: z
    .enum(['ONE_WEEK', 'ONE_MONTH', 'THREE_MONTHS', 'SIX_MONTHS', 'ONE_YEAR'])
    .nullable()
    .describe('How long the token works. `null` means it never expires.'),
  scope: ApiTokenScopeSchema.optional().describe(
    'How far the token reaches: the documents of its team, the whole team, the organisation of the team, or the whole instance. Each level includes the ones before it. Defaults to DOCUMENTS.',
  ),
});

export const ZCreateApiTokenResponseSchema = z.object({
  id: z.number(),
  token: z.string(),
  scope: ApiTokenScopeSchema,
  expires: z.date().nullable(),
});
