import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteApiTokenMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/token/delete',
    summary: 'Delete API token',
    description: 'Delete an API token. It stops working at once. Needs a token with team access.',
    tags: ['API Token'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZDeleteApiTokenRequestSchema = z.object({
  id: z.number().min(1),
  teamId: z.number(),
});

export const ZDeleteApiTokenResponseSchema = ZSuccessResponseSchema;
