import { deleteTokenById } from '@documenso/lib/server-only/public-api/delete-api-token-by-id';

import { ZGenericSuccessResponse } from '../schema';
import { authenticatedProcedure } from '../trpc';
import {
  deleteApiTokenMeta,
  ZDeleteApiTokenRequestSchema,
  ZDeleteApiTokenResponseSchema,
} from './delete-api-token.types';

export const deleteApiTokenRoute = authenticatedProcedure
  .meta(deleteApiTokenMeta)
  .input(ZDeleteApiTokenRequestSchema)
  .output(ZDeleteApiTokenResponseSchema)
  .mutation(async ({ input, ctx }) => {
    const { id, teamId } = input;

    ctx.logger.info({
      input: {
        id,
        teamId,
      },
    });

    await deleteTokenById({
      id,
      teamId,
      userId: ctx.user.id,
    });

    return ZGenericSuccessResponse;
  });
