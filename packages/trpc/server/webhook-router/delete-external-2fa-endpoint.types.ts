import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteExternal2FAEndpointMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/external-2fa-endpoint/delete',
    summary: 'Delete external 2FA endpoint',
    description: 'Remove the endpoint. Needs a token with team access.',
    tags: ['External 2FA'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZDeleteExternal2FAEndpointResponseSchema = ZSuccessResponseSchema;
