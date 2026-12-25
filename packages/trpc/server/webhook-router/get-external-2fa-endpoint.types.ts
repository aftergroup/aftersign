import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const getExternal2FAEndpointMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/external-2fa-endpoint',
    summary: 'Get external 2FA endpoint',
    description: 'The endpoint that receives signer codes, or `null`. Needs a token with team access.',
    tags: ['External 2FA'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZGetExternal2FAEndpointResponseSchema = z
  .object({
    id: z.string(),
    webhookUrl: z.string(),
    createdAt: z.date(),
  })
  .nullable();

export type TGetExternal2FAEndpointResponse = z.infer<typeof ZGetExternal2FAEndpointResponseSchema>;
