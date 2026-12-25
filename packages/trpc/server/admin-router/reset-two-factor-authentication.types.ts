import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const resetTwoFactorMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/user/reset-two-factor',
    summary: 'Reset two-factor authentication',
    description:
      'Turn off two-factor authentication for someone who lost their device. Needs a token with admin access.',
    tags: ['Admin: Users'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZResetTwoFactorRequestSchema = z.object({
  userId: z.number(),
});

export const ZResetTwoFactorResponseSchema = ZSuccessResponseSchema;

export type TResetTwoFactorRequest = z.infer<typeof ZResetTwoFactorRequestSchema>;
export type TResetTwoFactorResponse = z.infer<typeof ZResetTwoFactorResponseSchema>;
