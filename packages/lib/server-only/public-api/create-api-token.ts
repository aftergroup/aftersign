import { prisma } from '@documenso/prisma';
import { ApiTokenScope } from '@prisma/client';
import type { Duration } from 'luxon';
import { DateTime } from 'luxon';

import { ORGANISATION_MEMBER_ROLE_PERMISSIONS_MAP } from '../../constants/organisations';
import { TEAM_MEMBER_ROLE_PERMISSIONS_MAP } from '../../constants/teams';
// temporary choice for testing only
import * as timeConstants from '../../constants/time';
import { AppError, AppErrorCode } from '../../errors/app-error';
import { alphaid } from '../../universal/id';
import { isAdmin } from '../../utils/is-admin';
import { buildOrganisationWhereQuery } from '../../utils/organisations';
import { buildTeamWhereQuery } from '../../utils/teams';
import { hashString } from '../auth/hash';
import { isScopeWithin } from './api-token-scope';

type TimeConstants = typeof timeConstants & {
  [key: string]: number | Duration;
};

type CreateApiTokenInput = {
  userId: number;
  teamId: number;
  tokenName: string;
  expiresIn: string | null;
  scope?: ApiTokenScope;

  /**
   * The API token that asks for the new one, if it is not a person in the app. The new token never
   * reaches further or lives longer than this one.
   */
  createdBy?: {
    scope: ApiTokenScope;
    expires: Date | null;
  };
};

export const createApiToken = async ({
  userId,
  teamId,
  tokenName,
  expiresIn,
  scope = ApiTokenScope.DOCUMENTS,
  createdBy,
}: CreateApiTokenInput) => {
  const apiToken = `api_${alphaid(16)}`;

  const hashedToken = hashString(apiToken);

  const timeConstantsRecords: TimeConstants = timeConstants;

  const team = await prisma.team.findFirst({
    where: buildTeamWhereQuery({
      teamId,
      userId,
      roles: TEAM_MEMBER_ROLE_PERMISSIONS_MAP['MANAGE_TEAM'],
    }),
  });

  if (!team) {
    throw new AppError(AppErrorCode.UNAUTHORIZED, {
      message: 'You do not have permission to create a token for this team',
    });
  }

  if (createdBy && !isScopeWithin(scope, createdBy.scope)) {
    throw new AppError(AppErrorCode.FORBIDDEN, {
      message: 'A token cannot create a token with wider access than its own',
    });
  }

  await assertMayGrantScope({ scope, userId, organisationId: team.organisationId });

  const requestedExpiry = expiresIn ? DateTime.now().plus(timeConstantsRecords[expiresIn]).toJSDate() : null;

  const storedToken = await prisma.apiToken.create({
    data: {
      name: tokenName,
      token: hashedToken,
      scope,
      expires: earliest(requestedExpiry, createdBy?.expires ?? null),
      userId,
      teamId,
    },
  });

  return {
    id: storedToken.id,
    token: apiToken,
    scope: storedToken.scope,
    expires: storedToken.expires,
  };
};

type AssertMayGrantScopeOptions = {
  scope: ApiTokenScope;
  userId: number;
  organisationId: string;
};

/** The team role is already checked, which is enough for the two narrow scopes. */
const assertMayGrantScope = async ({ scope, userId, organisationId }: AssertMayGrantScopeOptions) => {
  if (scope === ApiTokenScope.ORGANISATION) {
    const organisation = await prisma.organisation.findFirst({
      where: buildOrganisationWhereQuery({
        organisationId,
        userId,
        roles: ORGANISATION_MEMBER_ROLE_PERMISSIONS_MAP['MANAGE_ORGANISATION'],
      }),
      select: {
        id: true,
      },
    });

    if (!organisation) {
      throw new AppError(AppErrorCode.UNAUTHORIZED, {
        message: 'You do not have permission to create a token for this organisation',
      });
    }
  }

  if (scope === ApiTokenScope.ADMIN) {
    const user = await prisma.user.findFirstOrThrow({
      where: {
        id: userId,
      },
      select: {
        roles: true,
      },
    });

    if (!isAdmin(user)) {
      throw new AppError(AppErrorCode.UNAUTHORIZED, {
        message: 'Only an instance admin can create a token with admin access',
      });
    }
  }
};

const earliest = (a: Date | null, b: Date | null) => {
  if (!a || !b) {
    return a ?? b;
  }

  return a < b ? a : b;
};
