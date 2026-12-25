import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';
import { ZWebhookUrlSchema } from './schema';

export const createExternal2FAEndpointMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/external-2fa-endpoint/create',
    summary: 'Create external 2FA endpoint',
    description:
      'Set the endpoint that receives signer codes. The signing secret is only shown in this response. Needs a token with team access.',
    tags: ['External 2FA'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZCreateExternal2FAEndpointRequestSchema = z.object({
  webhookUrl: ZWebhookUrlSchema,
});

export const ZCreateExternal2FAEndpointResponseSchema = z.object({
  id: z.string(),
  webhookUrl: z.string(),
  secret: z.string(),
});

export type TCreateExternal2FAEndpointRequest = z.infer<typeof ZCreateExternal2FAEndpointRequestSchema>;
export type TCreateExternal2FAEndpointResponse = z.infer<typeof ZCreateExternal2FAEndpointResponseSchema>;
