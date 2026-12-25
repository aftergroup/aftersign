import { z } from 'zod';
import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const deleteEmailTransportMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/email-transport/delete',
    summary: 'Delete email transport',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Email'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteEmailTransportRequestSchema = z.object({
  id: z.string(),
});

export const ZDeleteEmailTransportResponseSchema = ZSuccessResponseSchema;
