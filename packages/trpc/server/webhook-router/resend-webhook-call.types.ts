import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const resendWebhookCallMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/webhook/call/resend',
    summary: 'Resend webhook call',
    description: 'Deliver a past call again. Needs a token with team access.',
    tags: ['Webhook'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZResendWebhookCallRequestSchema = z.object({
  webhookId: z.string(),
  webhookCallId: z.string(),
});

export const ZResendWebhookCallResponseSchema = ZSuccessResponseSchema;

export type TResendWebhookRequest = z.infer<typeof ZResendWebhookCallRequestSchema>;
export type TResendWebhookResponse = z.infer<typeof ZResendWebhookCallResponseSchema>;
