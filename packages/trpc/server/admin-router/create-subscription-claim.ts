import { prisma } from '@documenso/prisma';

import { adminProcedure } from '../trpc';
import {
  createSubscriptionClaimMeta,
  ZCreateSubscriptionClaimRequestSchema,
  ZCreateSubscriptionClaimResponseSchema,
} from './create-subscription-claim.types';

export const createSubscriptionClaimRoute = adminProcedure
  .meta(createSubscriptionClaimMeta)
  .input(ZCreateSubscriptionClaimRequestSchema)
  .output(ZCreateSubscriptionClaimResponseSchema)
  .mutation(async ({ input, ctx }) => {
    const {
      name,
      teamCount,
      memberCount,
      envelopeItemCount,
      recipientCount,
      envelopeContentCount,
      envelopeContentImageCount,
      flags,
      documentRateLimits,
      documentQuota,
      emailRateLimits,
      emailQuota,
      apiRateLimits,
      apiQuota,
      emailTransportId,
    } = input;

    ctx.logger.info({
      input,
    });

    const claim = await prisma.subscriptionClaim.create({
      data: {
        name,
        teamCount,
        envelopeItemCount,
        recipientCount,
        envelopeContentCount,
        envelopeContentImageCount,
        memberCount,
        flags,
        documentRateLimits,
        documentQuota,
        emailRateLimits,
        emailQuota,
        apiRateLimits,
        apiQuota,
        emailTransportId,
      },
    });

    return {
      id: claim.id,
    };
  });
