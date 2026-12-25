import { getTeam } from '@documenso/lib/server-only/team/get-team';

import { parseTeamReference } from '../../utils/parse-team-reference';
import { authenticatedProcedure } from '../trpc';
import { getTeamMeta, ZGetTeamRequestSchema, ZGetTeamResponseSchema } from './get-team.types';

export const getTeamRoute = authenticatedProcedure
  .meta(getTeamMeta)
  .input(ZGetTeamRequestSchema)
  .output(ZGetTeamResponseSchema)
  .query(async ({ input, ctx }) => {
    const { teamReference } = input;

    ctx.logger.info({
      input: {
        teamReference,
      },
    });

    return await getTeam({
      teamReference: ctx.apiToken ? parseTeamReference(teamReference) : teamReference,
      userId: ctx.user.id,
    });
  });
