import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const resealDocumentMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/document/reseal',
    summary: 'Reseal document',
    description: 'Seal a completed document again. Needs a token with admin access.',
    tags: ['Admin: Documents'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZResealDocumentRequestSchema = z.object({
  id: z.string(),
});

export const ZResealDocumentResponseSchema = ZSuccessResponseSchema;

export type TResealDocumentRequest = z.infer<typeof ZResealDocumentRequestSchema>;
export type TResealDocumentResponse = z.infer<typeof ZResealDocumentResponseSchema>;
