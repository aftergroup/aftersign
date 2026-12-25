import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';
import { isScopeWithin } from '@documenso/lib/server-only/public-api/api-token-scope';
import { prisma } from '@documenso/prisma';
import { ApiTokenScope } from '@prisma/client';

import { parseTeamReference } from '../utils/parse-team-reference';
import { readRawInput } from './read-raw-input';

/** What a route asks of an API token. People signed in to the app are not affected. */
export type TokenAccess = {
  scope: ApiTokenScope;

  /**
   * Where the route finds what it works on:
   *
   * - `input`: `teamId`, `teamReference`, `organisationId` or `organisationReference` in the request.
   * - `token`: the team the token belongs to. Nothing in the request can point anywhere else.
   * - `teamGroup` and `organisationGroup`: the group whose `id` is in the request.
   */
  target: 'input' | 'token' | 'teamGroup' | 'organisationGroup';
};

type AssertTokenAccessOptions = {
  access: TokenAccess;
  apiToken: {
    scope: ApiTokenScope;
    user: {
      id: number;
    };
    teamId: number;
    team: {
      organisationId: string;
    };
  };
  getRawInput: () => Promise<unknown>;
};

/**
 * Routes check what the user behind a token may do, and that user can belong to several teams and
 * organisations. This keeps the token inside the team or organisation it was created in.
 */
export const assertTokenAccess = async ({ access, apiToken, getRawInput }: AssertTokenAccessOptions) => {
  assertTokenScope({ scope: apiToken.scope, required: access.scope });

  if (access.scope === ApiTokenScope.ADMIN || access.target === 'token') {
    return;
  }

  const { teams, organisationIds } = await findTargets({
    target: access.target,
    input: readRawInput(await getRawInput()),
    userId: apiToken.user.id,
  });

  const mayReachOrganisation = isScopeWithin(ApiTokenScope.ORGANISATION, apiToken.scope);

  const isTeamInReach = (team: TargetTeam) =>
    mayReachOrganisation ? team.organisationId === apiToken.team.organisationId : team.id === apiToken.teamId;

  const isInReach =
    teams.length + organisationIds.length > 0 &&
    teams.every(isTeamInReach) &&
    organisationIds.every((id) => mayReachOrganisation && id === apiToken.team.organisationId);

  if (!isInReach) {
    throw new AppError(AppErrorCode.NOT_FOUND, {
      message: 'Not found, or outside what this API token can reach',
    });
  }
};

type AssertTokenScopeOptions = {
  scope: ApiTokenScope;
  required: ApiTokenScope;
};

export const assertTokenScope = ({ scope, required }: AssertTokenScopeOptions) => {
  if (!isScopeWithin(required, scope)) {
    throw new AppError(AppErrorCode.FORBIDDEN, {
      message: `This endpoint needs an API token with ${required} access, and this one has ${scope} access`,
    });
  }
};

type TargetTeam = {
  id: number;
  organisationId: string;
};

type Targets = {
  teams: TargetTeam[];
  organisationIds: string[];
};

const MAX_ID = 2_147_483_647;

const NOWHERE: Targets = { teams: [], organisationIds: [] };

const isGiven = (value: unknown): value is NonNullable<unknown> => value !== undefined && value !== null;

/** Zero, which no team has, when the value cannot be an id. */
const toTeamId = (value: unknown) => {
  const id = Number(value);

  return Number.isInteger(id) && id > 0 && id <= MAX_ID ? id : 0;
};

type FindTargetsOptions = {
  target: TokenAccess['target'];
  input: Record<string, unknown>;
  userId: number;
};

const findTargets = async ({ target, input, userId }: FindTargetsOptions): Promise<Targets> => {
  if (target === 'teamGroup') {
    const group = await prisma.teamGroup.findFirst({
      where: {
        id: String(input.id),
      },
      select: {
        team: {
          select: {
            id: true,
            organisationId: true,
          },
        },
      },
    });

    return group ? { teams: [group.team], organisationIds: [] } : NOWHERE;
  }

  if (target === 'organisationGroup') {
    const group = await prisma.organisationGroup.findFirst({
      where: {
        id: String(input.id),
      },
      select: {
        organisationId: true,
      },
    });

    return group ? { teams: [], organisationIds: [group.organisationId] } : NOWHERE;
  }

  const results = await Promise.all([
    isGiven(input.teamId) ? findTeams({ id: toTeamId(input.teamId) }) : [],
    isGiven(input.teamReference) ? findTeams(toTeamWhere(input.teamReference)) : [],
    isGiven(input.organisationReference)
      ? findOrganisationIds({ reference: String(input.organisationReference), userId })
      : [],
  ]);

  const [teamsById, teamsByReference, organisationIdsByReference] = results;

  const isMissing =
    (isGiven(input.teamId) && teamsById.length === 0) ||
    (isGiven(input.teamReference) && teamsByReference.length === 0) ||
    (isGiven(input.organisationReference) && organisationIdsByReference.length === 0);

  if (isMissing) {
    return NOWHERE;
  }

  return {
    teams: [...teamsById, ...teamsByReference],
    organisationIds: [
      ...(isGiven(input.organisationId) ? [String(input.organisationId)] : []),
      ...organisationIdsByReference,
    ],
  };
};

/** The same reading of a reference as the route has, so that both look at the same team. */
const toTeamWhere = (reference: unknown) => {
  const teamReference = parseTeamReference(String(reference));

  return typeof teamReference === 'number' ? { id: toTeamId(teamReference) } : { url: teamReference };
};

const findTeams = async (where: { id: number } | { url: string }) => {
  return await prisma.team.findMany({
    where,
    select: {
      id: true,
      organisationId: true,
    },
  });
};

type FindOrganisationIdsOptions = {
  reference: string;
  userId: number;
};

/**
 * One organisation can have the ID that another took as its URL. The routes look only among the
 * organisations of the user, and so does this, or a stranger could block a token by taking such a URL.
 */
const findOrganisationIds = async ({ reference, userId }: FindOrganisationIdsOptions) => {
  const organisations = await prisma.organisation.findMany({
    where: {
      OR: [
        {
          id: reference,
        },
        {
          url: reference,
        },
      ],
      members: {
        some: {
          userId,
        },
      },
    },
    select: {
      id: true,
    },
  });

  return organisations.map(({ id }) => id);
};
