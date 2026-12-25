import ApiTokenSchema from '@documenso/prisma/generated/zod/modelSchema/ApiTokenSchema';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const getApiTokensMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/token',
    summary: 'List API tokens',
    description:
      'The API tokens of the team the token belongs to. The tokens themselves are never shown again. Needs a token with team access.',
    tags: ['API Token'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZGetApiTokensRequestSchema = z.void();

export const ZGetApiTokensResponseSchema = z.array(
  ApiTokenSchema.pick({
    id: true,
    name: true,
    scope: true,
    createdAt: true,
    expires: true,
    lastUsedAt: true,
  }),
);

export type TGetApiTokensResponse = z.infer<typeof ZGetApiTokensResponseSchema>;
