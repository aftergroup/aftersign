import { z } from 'zod';
import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const sendTestEmailTransportMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/email-transport/send-test',
    summary: 'Send test email',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Email'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZSendTestEmailTransportRequestSchema = z.object({
  id: z.string(),
  to: z.string().email(),
});

export const ZSendTestEmailTransportResponseSchema = ZSuccessResponseSchema;

export type TSendTestEmailTransportResponse = z.infer<typeof ZSendTestEmailTransportResponseSchema>;
