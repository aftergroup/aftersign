import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const testExternal2FAEndpointMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/external-2fa-endpoint/test',
    summary: 'Test external 2FA endpoint',
    description: 'Send a sample code to the endpoint. Needs a token with team access.',
    tags: ['External 2FA'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZTestExternal2FAEndpointResponseSchema = z.object({
  success: z.boolean(),
  responseCode: z.number().describe('The HTTP status of the response, or 0 when no response arrived.'),
});

export type TTestExternal2FAEndpointResponse = z.infer<typeof ZTestExternal2FAEndpointResponseSchema>;
