import { getApiTokens } from '@documenso/lib/server-only/public-api/get-api-tokens';

import { authenticatedProcedure } from '../trpc';
import { getApiTokensMeta, ZGetApiTokensRequestSchema, ZGetApiTokensResponseSchema } from './get-api-tokens.types';

export const getApiTokensRoute = authenticatedProcedure
  .meta(getApiTokensMeta)
  .input(ZGetApiTokensRequestSchema)
  .output(ZGetApiTokensResponseSchema)
  .query(async ({ ctx }) => {
    const { teamId } = ctx;

    ctx.logger.info({
      input: {
        teamId,
      },
    });

    return await getApiTokens({ userId: ctx.user.id, teamId });
  });
