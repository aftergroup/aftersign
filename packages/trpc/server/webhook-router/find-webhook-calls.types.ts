import { ZFindResultResponse, ZFindSearchParamsSchema } from '@documenso/lib/types/search-params';
import WebhookCallSchema from '@documenso/prisma/generated/zod/modelSchema/WebhookCallSchema';
import { WebhookCallStatus, WebhookTriggerEvents } from '@prisma/client';
import { z } from 'zod';
import { zQueryArray } from '../../utils/zod-query';
import type { TrpcRouteMeta } from '../trpc';

export const findWebhookCallsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/webhook/{webhookId}/call',
    summary: 'Find webhook calls',
    description: 'The deliveries of a webhook, with what was sent and answered. Needs a token with team access.',
    tags: ['Webhook'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'token',
  },
};

export const ZFindWebhookCallsRequestSchema = ZFindSearchParamsSchema.extend({
  webhookId: z.string(),
  status: z.nativeEnum(WebhookCallStatus).optional(),
  events: zQueryArray(z.nativeEnum(WebhookTriggerEvents)).refine((arr) => !arr || new Set(arr).size === arr.length, {
    message: 'Events must be unique',
  }),
});

export const ZFindWebhookCallsResponseSchema = ZFindResultResponse.extend({
  data: WebhookCallSchema.pick({
    webhookId: true,
    status: true,
    event: true,
    eventType: true,
    id: true,
    url: true,
    responseCode: true,
    createdAt: true,
  })
    .extend({
      requestBody: z.unknown(),
      responseHeaders: z.unknown().nullable(),
      responseBody: z.unknown().nullable(),
    })
    .array(),
});

export type TFindWebhookCallsRequest = z.infer<typeof ZFindWebhookCallsRequestSchema>;
export type TFindWebhookCallsResponse = z.infer<typeof ZFindWebhookCallsResponseSchema>;
