import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';
import { prisma } from '@documenso/prisma';

import { authenticatedProcedure } from '../trpc';
import {
  getCurrentApiTokenMeta,
  ZGetCurrentApiTokenRequestSchema,
  ZGetCurrentApiTokenResponseSchema,
} from './get-current-api-token.types';

export const getCurrentApiTokenRoute = authenticatedProcedure
  .meta(getCurrentApiTokenMeta)
  .input(ZGetCurrentApiTokenRequestSchema)
  .output(ZGetCurrentApiTokenResponseSchema)
  .query(async ({ ctx }) => {
    if (!ctx.apiToken) {
      throw new AppError(AppErrorCode.INVALID_REQUEST, {
        message: 'This request was not made with an API token',
      });
    }

    const { team, ...apiToken } = await prisma.apiToken.findUniqueOrThrow({
      where: {
        id: ctx.apiToken.id,
      },
      select: {
        id: true,
        name: true,
        scope: true,
        createdAt: true,
        expires: true,
        team: {
          select: {
            id: true,
            name: true,
            url: true,
            organisation: {
              select: {
                id: true,
                name: true,
                url: true,
              },
            },
          },
        },
      },
    });

    const { organisation, ...currentTeam } = team;

    return {
      ...apiToken,
      team: currentTeam,
      organisation,
      user: {
        id: ctx.user.id,
        name: ctx.user.name,
        email: ctx.user.email,
      },
    };
  });
