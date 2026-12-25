import { zEmail } from '@documenso/lib/utils/zod';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateRecipientMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/recipient/update',
    summary: 'Update recipient',
    description: 'Correct the name, email or role of a recipient of any document. Needs a token with admin access.',
    tags: ['Admin: Documents'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateRecipientRequestSchema = z.object({
  id: z.number().min(1),
  name: z.string().optional(),
  email: zEmail().optional(),
  role: z.enum(['CC', 'SIGNER', 'VIEWER', 'APPROVER', 'ASSISTANT']).optional(),
});

export const ZUpdateRecipientResponseSchema = ZSuccessResponseSchema;

export type TUpdateRecipientRequest = z.infer<typeof ZUpdateRecipientRequestSchema>;
export type TUpdateRecipientResponse = z.infer<typeof ZUpdateRecipientResponseSchema>;
