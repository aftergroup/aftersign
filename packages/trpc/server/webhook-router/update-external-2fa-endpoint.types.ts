import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';
import { ZWebhookUrlSchema } from './schema';

export const updateExternal2FAEndpointMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/external-2fa-endpoint/update',
    summary: 'Update external 2FA endpoint',
    description: 'Change the address of the endpoint. Needs a token with team access.',
    tags: ['External 2FA'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZUpdateExternal2FAEndpointRequestSchema = z.object({
  data: z.object({
    webhookUrl: ZWebhookUrlSchema,
  }),
});

export const ZUpdateExternal2FAEndpointResponseSchema = ZSuccessResponseSchema;

export type TUpdateExternal2FAEndpointRequest = z.infer<typeof ZUpdateExternal2FAEndpointRequestSchema>;
