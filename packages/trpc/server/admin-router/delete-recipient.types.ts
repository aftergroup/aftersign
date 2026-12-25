import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteRecipientMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/recipient/delete',
    summary: 'Delete recipient',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Documents'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteRecipientRequestSchema = z.object({
  id: z.number().min(1),
  reason: z.string().trim().min(1).max(500),
});

export const ZDeleteRecipientResponseSchema = ZSuccessResponseSchema;

export type TDeleteRecipientRequest = z.infer<typeof ZDeleteRecipientRequestSchema>;
export type TDeleteRecipientResponse = z.infer<typeof ZDeleteRecipientResponseSchema>;
