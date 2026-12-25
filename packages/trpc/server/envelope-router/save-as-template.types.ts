import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const saveAsTemplateMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/envelope/save-as-template',
    summary: 'Save envelope as template',
    description: 'Create a template from a document.',
    tags: ['Envelope'],
  },
  tokenAccess: {
    scope: 'DOCUMENTS',
    target: 'token',
  },
};

export const ZSaveAsTemplateRequestSchema = z.object({
  envelopeId: z.string().min(1).describe('The ID of the envelope to save as a template.'),
  includeRecipients: z.boolean(),
  includeFields: z.boolean(),
});

export const ZSaveAsTemplateResponseSchema = z.object({
  id: z.string().describe('The ID of the newly created template envelope.'),
});

export type TSaveAsTemplateRequest = z.infer<typeof ZSaveAsTemplateRequestSchema>;
export type TSaveAsTemplateResponse = z.infer<typeof ZSaveAsTemplateResponseSchema>;
