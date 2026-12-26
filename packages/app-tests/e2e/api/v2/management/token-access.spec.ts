import { AppErrorCode } from '@documenso/lib/errors/app-error';
import { createApiToken } from '@documenso/lib/server-only/public-api/create-api-token';
import { createTeam } from '@documenso/lib/server-only/team/create-team';
import { prisma } from '@documenso/prisma';
import { seedOrganisationMembers } from '@documenso/prisma/seed/organisations';
import { seedTeam, seedTeamMember } from '@documenso/prisma/seed/teams';
import { seedUser } from '@documenso/prisma/seed/users';
import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { ApiTokenScope, OrganisationGroupType, OrganisationMemberRole, Role, TeamMemberRole } from '@prisma/client';
import { nanoid } from 'nanoid';

import { API_URL, apiAs, createToken, expectOk } from './helpers';

test.describe.configure({
  mode: 'parallel',
});

type Operation = {
  method: 'get' | 'post';
  path: string;
};

const getOperations = async (request: APIRequestContext): Promise<Operation[]> => {
  const response = await request.get(`${API_URL}/admin/openapi.json`);
  const { paths } = await response.json();

  return Object.entries<Record<string, unknown>>(paths).flatMap(([path, methods]) =>
    Object.keys(methods).flatMap((method) => (method === 'get' || method === 'post' ? [{ method, path }] : [])),
  );
};

/** Everything a token could already do before access levels, plus the document endpoints added with them. */
const isDocumentPath = (path: string) =>
  /^\/(document|envelope|template|organisation-template|folder|embedding|company|token\/current)(\/|-|$)/.test(path);

/** Calls every endpoint with nothing useful in it, and returns the ones that let the token past the scope check. */
const findPathsLetThrough = async (request: APIRequestContext, token: string) => {
  const api = apiAs(request, token);
  const operations = await getOperations(request);
  const letThrough: string[] = [];

  const checkOperation = async ({ method, path }: Operation) => {
    const url = path.replace(/\{[^}]+\}/g, '999999999');
    const response = method === 'get' ? await api.get(url) : await api.post(url, {});

    if (response.status() !== 403) {
      letThrough.push(path);
    }
  };

  for (let index = 0; index < operations.length; index += 10) {
    await Promise.all(operations.slice(index, index + 10).map(checkOperation));
  }

  return { operations, letThrough };
};

/** One user, in two organisations, with two teams in the first. */
const seedReach = async () => {
  const { user, organisation, team } = await seedUser();
  const sibling = await createTeam({
    userId: user.id,
    organisationId: organisation.id,
    teamName: 'Sibling',
    teamUrl: `sibling-${nanoid(8)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, 'x')}`,
    inheritMembers: true,
  });
  const other = await seedTeam();

  await seedOrganisationMembers({
    organisationId: other.organisation.id,
    members: [
      {
        email: user.email,
        organisationRole: OrganisationMemberRole.ADMIN,
      },
    ],
  });

  return { user, organisation, team, sibling, other };
};

test.describe('what each access level opens', () => {
  test('a token without a level reaches documents and nothing else', async ({ request }) => {
    test.setTimeout(180_000);

    const { user, team } = await seedUser({ isAdmin: true });
    const token = await createToken({ userId: user.id, teamId: team.id });

    const { operations, letThrough } = await findPathsLetThrough(request, token);

    expect(operations.length).toBeGreaterThan(200);
    expect(letThrough.filter((path) => !isDocumentPath(path))).toEqual([]);
    // The other half: levels must not close anything that tokens could do before.
    expect(
      operations.map(({ path }) => path).filter((path) => isDocumentPath(path) && !letThrough.includes(path)),
    ).toEqual([]);
  });

  test('a team token does not reach organisation or admin endpoints', async ({ request }) => {
    test.setTimeout(180_000);

    const { user, team } = await seedUser({ isAdmin: true });
    const token = await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.TEAM });

    const { letThrough } = await findPathsLetThrough(request, token);

    expect(letThrough).toContain('/team/{teamId}/member');
    expect(letThrough.filter((path) => path.startsWith('/admin/'))).toEqual([]);
    expect(letThrough.filter((path) => path.startsWith('/organisation/'))).toEqual([]);
    expect(letThrough).not.toContain('/team/create');
    expect(letThrough).not.toContain('/team/delete');
  });

  test('an organisation token does not reach admin endpoints', async ({ request }) => {
    test.setTimeout(180_000);

    const { user, team } = await seedUser({ isAdmin: true });
    const token = await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.ORGANISATION });

    const { letThrough } = await findPathsLetThrough(request, token);

    expect(letThrough).toContain('/organisation/update');
    expect(letThrough.filter((path) => path.startsWith('/admin/'))).toEqual([]);
  });

  test('requests without a token or with a wrong one are refused', async ({ request }) => {
    expect((await request.get(`${API_URL}/webhook`)).status()).toBe(401);
    expect((await request.get(`${API_URL}/admin/user`)).status()).toBe(401);
    expect((await apiAs(request, 'api_wrong').get('/admin/user')).status()).toBe(401);
  });
});

test.describe('where a token stops', () => {
  test('a team token stays in its team, even when its user belongs to others', async ({ request }) => {
    const { user, team, sibling, other } = await seedReach();
    const api = apiAs(request, await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.TEAM }));

    await expectOk(await api.get(`/team/${team.id}/member`));
    await expectOk(await api.get(`/team/${team.url}`));

    for (const outside of [sibling, other.team]) {
      expect((await api.get(`/team/${outside.id}/member`)).status()).toBe(404);
      expect((await api.get(`/team/${outside.url}`)).status()).toBe(404);

      const update = await api.post('/team/update', { teamId: outside.id, data: { name: 'Taken' } });
      expect(update.status()).toBe(404);

      const token = await api.post('/token/create', {
        teamId: outside.id,
        tokenName: 'escape',
        expirationDate: null,
      });
      expect(token.status()).toBe(404);
    }

    expect(await prisma.team.count({ where: { id: { in: [sibling.id, other.team.id] }, name: 'Taken' } })).toBe(0);
  });

  test('an organisation token reaches sibling teams but not another organisation', async ({ request }) => {
    const { user, organisation, team, sibling, other } = await seedReach();
    const api = apiAs(
      request,
      await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.ORGANISATION }),
    );

    await expectOk(await api.get(`/team/${sibling.id}/member`));
    await expectOk(await api.get(`/organisation/${organisation.id}/member`));

    expect((await api.get(`/organisation/${other.organisation.id}/member`)).status()).toBe(404);
    expect((await api.get(`/organisation/${other.organisation.url}`)).status()).toBe(404);
    expect((await api.get(`/team/${other.team.id}/member`)).status()).toBe(404);

    const create = await api.post('/team/create', {
      organisationId: other.organisation.id,
      teamName: 'Taken',
      teamUrl: `taken-${other.team.id}`,
      inheritMembers: true,
    });
    expect(create.status()).toBe(404);

    // Naming both an allowed and a foreign target must not help either.
    const avatar = await api.post('/avatar/update', {
      bytes: null,
      teamId: team.id,
      organisationId: other.organisation.id,
    });
    expect(avatar.status()).toBe(404);
  });

  test('a group is looked up, not taken on trust', async ({ request }) => {
    const { user, team, other } = await seedReach();
    const api = apiAs(
      request,
      await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.ORGANISATION }),
    );

    const organisationGroup = await prisma.organisationGroup.findFirstOrThrow({
      where: { organisationId: other.organisation.id },
    });
    const teamGroup = await prisma.teamGroup.findFirstOrThrow({ where: { teamId: other.team.id } });

    const updateOrganisationGroup = await api.post('/organisation/group/update', {
      id: organisationGroup.id,
      name: 'Taken',
      organisationId: team.organisationId,
    });
    expect(updateOrganisationGroup.status()).toBe(404);

    const updateTeamGroup = await api.post('/team/group/update', {
      id: teamGroup.id,
      data: { teamRole: TeamMemberRole.ADMIN },
      teamId: team.id,
    });
    expect(updateTeamGroup.status()).toBe(404);
  });

  test('a payload cannot point the check at one team and the route at another', async ({ request }) => {
    const { user, team, sibling } = await seedReach();
    const api = apiAs(request, await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.TEAM }));

    const decoy = await api.post('/team/update', {
      payload: JSON.stringify({ teamId: team.id }),
      teamId: sibling.id,
      data: { name: 'Taken' },
    });
    expect(decoy.status()).toBe(400);

    // The form routes also read a payload that is not text.
    const plainPayload = await api.post('/team/settings/branding-logo/update', {
      teamId: team.id,
      payload: { teamId: sibling.id },
    });
    expect(plainPayload.status()).toBe(400);

    const reverse = await api.postForm('/team/settings/branding-logo/update', {
      payload: JSON.stringify({ teamId: sibling.id }),
      teamId: String(team.id),
    });
    expect(reverse.status()).toBe(400);

    const form = await api.postForm('/team/settings/branding-logo/update', {
      payload: JSON.stringify({ teamId: sibling.id }),
    });
    expect(form.status()).toBe(404);

    const { name } = await prisma.team.findUniqueOrThrow({ where: { id: sibling.id } });
    expect(name).toBe('Sibling');

    await expectOk(
      await api.postForm('/team/settings/branding-logo/update', { payload: JSON.stringify({ teamId: team.id }) }),
    );
  });

  test('nobody else can block a token by taking an ID as their address', async ({ request }) => {
    const { user, team, organisation } = await seedUser();
    const stranger = await seedUser();
    const api = apiAs(
      request,
      await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.ORGANISATION }),
    );

    await prisma.team.update({ where: { id: stranger.team.id }, data: { url: String(team.id) } });
    // A new organisation has its own ID as its address, so it has to let go of it first.
    await prisma.organisation.update({ where: { id: organisation.id }, data: { url: `moved-${team.id}` } });
    await prisma.organisation.update({ where: { id: stranger.organisation.id }, data: { url: organisation.id } });

    expect(await expectOk(await api.get(`/team/${team.id}`))).toMatchObject({ id: team.id });
    expect(await expectOk(await api.get(`/organisation/${organisation.id}`))).toMatchObject({ id: organisation.id });
  });

  test('a stopped venue stays closed to a token from a paid one', async ({ request }) => {
    const { user, organisation, team, sibling } = await seedReach();
    const api = apiAs(
      request,
      await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.ORGANISATION }),
    );
    const group = await prisma.organisationGroup.create({
      data: {
        id: `org_group_${nanoid()}`,
        name: 'Waiters',
        type: OrganisationGroupType.CUSTOM,
        organisationRole: OrganisationMemberRole.MEMBER,
        organisationId: organisation.id,
        teamGroups: {
          create: {
            id: `team_group_${nanoid()}`,
            teamId: sibling.id,
            teamRole: TeamMemberRole.MEMBER,
          },
        },
      },
      include: { teamGroups: true },
    });

    // The IDs come from the portal. A team ID is as good as any and never repeats.
    await prisma.aftersignCustomer.create({
      data: {
        id: team.id,
        organisationId: organisation.id,
        setups: {
          create: [
            { id: team.id, teamId: team.id, active: true, seats: 5, adminEmail: user.email },
            { id: sibling.id, teamId: sibling.id, active: false, seats: 5, adminEmail: user.email },
          ],
        },
      },
    });

    await expectOk(await api.post('/team/update', { teamId: team.id, data: { name: 'Paid' } }));

    for (const teamId of [sibling.id, String(sibling.id)]) {
      const response = await api.post('/team/update', { teamId, data: { name: 'Taken' } });
      expect(response.status()).toBe(403);
    }

    const updateGroup = await api.post('/team/group/update', {
      id: group.teamGroups[0].id,
      data: { teamRole: TeamMemberRole.ADMIN },
    });
    expect(updateGroup.status()).toBe(403);

    expect((await prisma.team.findUniqueOrThrow({ where: { id: sibling.id } })).name).toBe('Sibling');
  });

  test('a token can do no more than its user', async ({ request }) => {
    const { team, organisation } = await seedUser();
    const manager = await seedTeamMember({ teamId: team.id, role: TeamMemberRole.ADMIN });

    // Checked when the token is made, so the role is taken away afterwards.
    const token = await createToken({ userId: manager.id, teamId: team.id, scope: ApiTokenScope.TEAM });
    const api = apiAs(request, token);

    await expectOk(await api.get('/webhook'));
    await prisma.organisationMember.deleteMany({
      where: { userId: manager.id, organisationId: organisation.id },
    });

    const update = await api.post('/team/update', { teamId: team.id, data: { name: 'Taken' } });
    expect(update.ok()).toBe(false);
    expect((await prisma.team.findUniqueOrThrow({ where: { id: team.id } })).name).not.toBe('Taken');
  });

  test('admin access ends when its user stops being an admin', async ({ request }) => {
    const { user, team } = await seedUser({ isAdmin: true });
    const api = apiAs(request, await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.ADMIN }));

    await expectOk(await api.get('/admin/user', { perPage: 1 }));
    await prisma.user.update({ where: { id: user.id }, data: { roles: [Role.USER] } });

    expect((await api.get('/admin/user', { perPage: 1 })).status()).toBe(401);
  });
});

test.describe('tokens that make tokens', () => {
  test('never pass on more than they have', async ({ request }) => {
    const { user, team } = await seedUser({ isAdmin: true });
    const api = apiAs(
      request,
      await createToken({ userId: user.id, teamId: team.id, scope: ApiTokenScope.TEAM, expiresIn: 'ONE_WEEK' }),
    );

    const body = { teamId: team.id, tokenName: 'child', expirationDate: null };

    for (const scope of [ApiTokenScope.ORGANISATION, ApiTokenScope.ADMIN]) {
      expect((await api.post('/token/create', { ...body, scope })).status()).toBe(403);
    }

    const child = await expectOk(await api.post('/token/create', body));

    expect(child.scope).toBe(ApiTokenScope.DOCUMENTS);
    // Asked to never expire, but it cannot outlive the token that made it.
    expect(new Date(child.expires).getTime()).toBeLessThan(Date.now() + 8 * 24 * 60 * 60 * 1000);

    const current = await expectOk(await apiAs(request, child.token).get('/token/current'));
    expect(current).toMatchObject({ name: 'child', scope: 'DOCUMENTS', team: { id: team.id }, user: { id: user.id } });

    const list = await expectOk(await api.get('/token'));
    expect(list.map(({ name }: { name: string }) => name)).toContain('child');
    expect(JSON.stringify(list)).not.toContain(child.token);

    await expectOk(await api.post('/token/delete', { id: child.id, teamId: team.id }));
    expect((await apiAs(request, child.token).get('/token/current')).status()).toBe(401);
  });

  test('need the matching role behind them', async () => {
    const { team } = await seedUser();
    const teamAdmin = await seedTeamMember({ teamId: team.id, role: TeamMemberRole.ADMIN });

    const create = async (scope: ApiTokenScope) =>
      await createApiToken({
        userId: teamAdmin.id,
        teamId: team.id,
        tokenName: 'wide',
        expiresIn: null,
        scope,
      });

    await expect(create(ApiTokenScope.TEAM)).resolves.toMatchObject({ scope: ApiTokenScope.TEAM });
    await expect(create(ApiTokenScope.ORGANISATION)).rejects.toMatchObject({ code: AppErrorCode.UNAUTHORIZED });
    await expect(create(ApiTokenScope.ADMIN)).rejects.toMatchObject({ code: AppErrorCode.UNAUTHORIZED });
  });
});
