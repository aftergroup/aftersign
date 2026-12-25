import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteDocumentMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/document/delete',
    summary: 'Delete document',
    description: 'Delete any document. `reason` is sent to the owner. Needs a token with admin access.',
    tags: ['Admin: Documents'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteDocumentRequestSchema = z.object({
  id: z.string(),
  reason: z.string(),
});

export const ZDeleteDocumentResponseSchema = ZSuccessResponseSchema;

export type TDeleteDocumentRequest = z.infer<typeof ZDeleteDocumentRequestSchema>;
export type TDeleteDocumentResponse = z.infer<typeof ZDeleteDocumentResponseSchema>;
