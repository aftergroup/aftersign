import { captureServerEvent } from '@documenso/lib/server-only/analytics/capture-server-event';
import { createWebhook } from '@documenso/lib/server-only/webhooks/create-webhook';
import { deleteWebhookById } from '@documenso/lib/server-only/webhooks/delete-webhook-by-id';
import { editWebhook } from '@documenso/lib/server-only/webhooks/edit-webhook';
import { getWebhookById } from '@documenso/lib/server-only/webhooks/get-webhook-by-id';
import { getWebhooksByTeamId } from '@documenso/lib/server-only/webhooks/get-webhooks-by-team-id';
import { triggerTestWebhook } from '@documenso/lib/server-only/webhooks/trigger-test-webhook';
import { fireAndForget } from '@documenso/lib/universal/fire-and-forget';
import { prisma } from '@documenso/prisma';
import WebhookSchema from '@documenso/prisma/generated/zod/modelSchema/WebhookSchema';
import { z } from 'zod';

import { ZGenericSuccessResponse, ZSuccessResponseSchema } from '../schema';
import { authenticatedProcedure, router } from '../trpc';
import { createExternal2FAEndpointRoute } from './create-external-2fa-endpoint';
import { deleteExternal2FAEndpointRoute } from './delete-external-2fa-endpoint';
import { findWebhookCallsRoute } from './find-webhook-calls';
import { getExternal2FAEndpointRoute } from './get-external-2fa-endpoint';
import { resendWebhookCallRoute } from './resend-webhook-call';
import {
  ZCreateWebhookRequestSchema,
  ZDeleteWebhookRequestSchema,
  ZEditWebhookRequestSchema,
  ZGetWebhookByIdRequestSchema,
  ZTriggerTestWebhookRequestSchema,
} from './schema';
import { testExternal2FAEndpointRoute } from './test-external-2fa-endpoint';
import { updateExternal2FAEndpointRoute } from './update-external-2fa-endpoint';

export const webhookRouter = router({
  calls: {
    find: findWebhookCallsRoute,
    resend: resendWebhookCallRoute,
  },

  external2FAEndpoint: {
    get: getExternal2FAEndpointRoute,
    create: createExternal2FAEndpointRoute,
    update: updateExternal2FAEndpointRoute,
    delete: deleteExternal2FAEndpointRoute,
    test: testExternal2FAEndpointRoute,
  },

  getTeamWebhooks: authenticatedProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/webhook',
        summary: 'List webhooks',
        description: 'The webhooks of the team the token belongs to. Needs a token with team access.',
        tags: ['Webhook'],
      },
      tokenAccess: {
        scope: 'TEAM',
        target: 'token',
      },
    })
    .input(z.void())
    .output(WebhookSchema.array())
    .query(async ({ ctx }) => {
      ctx.logger.info({
        input: {
          teamId: ctx.teamId,
        },
      });

      return await getWebhooksByTeamId(ctx.teamId, ctx.user.id);
    }),

  getWebhookById: authenticatedProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/webhook/{id}',
        summary: 'Get webhook',
        description: 'One webhook, with its secret. Needs a token with team access.',
        tags: ['Webhook'],
      },
      tokenAccess: {
        scope: 'TEAM',
        target: 'token',
      },
    })
    .input(ZGetWebhookByIdRequestSchema)
    .output(WebhookSchema)
    .query(async ({ input, ctx }) => {
      const { id } = input;

      ctx.logger.info({
        input: {
          id,
        },
      });

      return await getWebhookById({
        id,
        userId: ctx.user.id,
        teamId: ctx.teamId,
      });
    }),

  createWebhook: authenticatedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/webhook/create',
        summary: 'Create webhook',
        description:
          'Call an address when something happens to a document or template. Needs a token with team access.',
        tags: ['Webhook'],
      },
      tokenAccess: {
        scope: 'TEAM',
        target: 'token',
      },
    })
    .input(ZCreateWebhookRequestSchema)
    .output(WebhookSchema)
    .mutation(async ({ input, ctx }) => {
      const { enabled, eventTriggers, secret, webhookUrl } = input;

      const webhook = await createWebhook({
        enabled,
        secret,
        webhookUrl,
        eventTriggers,
        teamId: ctx.teamId,
        userId: ctx.user.id,
      });

      fireAndForget(async () => {
        const team = await prisma.team.findFirst({
          where: { id: ctx.teamId },
          select: { organisationId: true },
        });

        captureServerEvent({
          event: 'App: Webhook Created',
          userId: ctx.user.id,
          teamId: ctx.teamId,
          organisationId: team?.organisationId,
          properties: {
            triggerCount: eventTriggers.length,
          },
        });
      });

      return webhook;
    }),

  deleteWebhook: authenticatedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/webhook/delete',
        summary: 'Delete webhook',
        description: 'Delete a webhook and the record of its calls. Needs a token with team access.',
        tags: ['Webhook'],
      },
      tokenAccess: {
        scope: 'TEAM',
        target: 'token',
      },
    })
    .input(ZDeleteWebhookRequestSchema)
    .output(ZSuccessResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const { id } = input;

      ctx.logger.info({
        input: {
          id,
        },
      });

      await deleteWebhookById({
        id,
        teamId: ctx.teamId,
        userId: ctx.user.id,
      });

      return ZGenericSuccessResponse;
    }),

  editWebhook: authenticatedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/webhook/update',
        summary: 'Update webhook',
        description:
          'Replace a webhook. Send every field: a webhook sent without `enabled` is turned off. Needs a token with team access.',
        tags: ['Webhook'],
      },
      tokenAccess: {
        scope: 'TEAM',
        target: 'token',
      },
    })
    .input(ZEditWebhookRequestSchema)
    .output(WebhookSchema)
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;

      ctx.logger.info({
        input: {
          id,
        },
      });

      return await editWebhook({
        id,
        data,
        userId: ctx.user.id,
        teamId: ctx.teamId,
      });
    }),

  testWebhook: authenticatedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/webhook/test',
        summary: 'Test webhook',
        description: 'Send sample data for one of the events the webhook listens to. Needs a token with team access.',
        tags: ['Webhook'],
      },
      tokenAccess: {
        scope: 'TEAM',
        target: 'token',
      },
    })
    .input(ZTriggerTestWebhookRequestSchema)
    .output(ZSuccessResponseSchema)
    .mutation(async ({ input, ctx }) => {
      const { id, event } = input;

      ctx.logger.info({
        input: {
          id,
          event,
        },
      });

      await triggerTestWebhook({
        id,
        event,
        userId: ctx.user.id,
        teamId: ctx.teamId,
      });

      return ZGenericSuccessResponse;
    }),
});
