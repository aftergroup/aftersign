import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const enableUserMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/user/enable',
    summary: 'Enable user',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Users'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZEnableUserRequestSchema = z.object({
  id: z.number().min(1),
});

export const ZEnableUserResponseSchema = ZSuccessResponseSchema;

export type TEnableUserRequest = z.infer<typeof ZEnableUserRequestSchema>;
export type TEnableUserResponse = z.infer<typeof ZEnableUserResponseSchema>;
