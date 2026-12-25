import { ZNameSchema } from '@documenso/lib/types/name';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const createUserMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/user/create',
    summary: 'Create user',
    description: 'Create an account. The person gets an email to set a password. Needs a token with admin access.',
    tags: ['Admin: Users'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZCreateUserRequestSchema = z.object({
  email: z.string().email().min(1),
  name: ZNameSchema,
});

export type TCreateUserRequest = z.infer<typeof ZCreateUserRequestSchema>;

export const ZCreateUserResponseSchema = z.object({
  userId: z.number(),
});

export type TCreateUserResponse = z.infer<typeof ZCreateUserResponseSchema>;
