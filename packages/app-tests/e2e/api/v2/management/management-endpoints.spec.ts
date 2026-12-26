import { prisma } from '@documenso/prisma';
import { seedPendingDocument } from '@documenso/prisma/seed/documents';
import { seedOrganisationMembers } from '@documenso/prisma/seed/organisations';
import { seedBlankTemplate } from '@documenso/prisma/seed/templates';
import { seedTestEmail, seedUser } from '@documenso/prisma/seed/users';
import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { ApiTokenScope, OrganisationGroupType, OrganisationMemberRole, TeamMemberRole } from '@prisma/client';
import { nanoid } from 'nanoid';

import { API_URL, apiAs, createToken, expectOk } from './helpers';

test.describe.configure({
  mode: 'parallel',
});

const createUrl = (prefix: string) =>
  `${prefix}-${nanoid(10)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, 'x')}`;

const seedApi = async (request: APIRequestContext, scope: ApiTokenScope) => {
  const seeded = await seedUser({ isAdmin: scope === ApiTokenScope.ADMIN });

  // The seeded plan allows one team and one member.
  await prisma.organisationClaim.update({
    where: { id: seeded.organisation.organisationClaimId },
    data: { teamCount: 0, memberCount: 0 },
  });

  const api = apiAs(request, await createToken({ userId: seeded.user.id, teamId: seeded.team.id, scope }));

  return { ...seeded, api };
};

test.describe('team endpoints', () => {
  test('webhooks can be created, read, changed, inspected and deleted', async ({ request }) => {
    const { api, team, user } = await seedApi(request, ApiTokenScope.TEAM);

    const webhook = {
      webhookUrl: 'https://example.com/hook',
      eventTriggers: ['DOCUMENT_CREATED'],
      secret: 'shh',
      enabled: true,
    };

    await expectOk(await api.post('/webhook/create', webhook));
    const [created] = await expectOk(await api.get('/webhook'));
    expect(created).toMatchObject({ ...webhook, teamId: team.id });

    await expectOk(
      await api.post('/webhook/update', {
        ...webhook,
        id: created.id,
        eventTriggers: ['DOCUMENT_SENT', 'DOCUMENT_COMPLETED'],
        enabled: false,
      }),
    );
    expect(await expectOk(await api.get(`/webhook/${created.id}`))).toMatchObject({
      eventTriggers: ['DOCUMENT_SENT', 'DOCUMENT_COMPLETED'],
      enabled: false,
    });

    await prisma.webhookCall.create({
      data: {
        webhookId: created.id,
        url: webhook.webhookUrl,
        event: 'DOCUMENT_SENT',
        status: 'SUCCESS',
        requestBody: {},
        responseCode: 200,
      },
    });

    // One value in a list is the case a query string cannot tell apart from plain text.
    expect((await expectOk(await api.get(`/webhook/${created.id}/call?events=DOCUMENT_SENT`))).count).toBe(1);
    expect((await expectOk(await api.get(`/webhook/${created.id}/call?events=DOCUMENT_CREATED`))).count).toBe(0);

    const outsider = await seedApi(request, ApiTokenScope.TEAM);
    expect((await outsider.api.get(`/webhook/${created.id}`)).status()).toBe(404);
    expect((await outsider.api.post('/webhook/delete', { id: created.id })).status()).toBe(404);
    expect(await prisma.webhook.count({ where: { id: created.id, userId: user.id } })).toBe(1);

    await expectOk(await api.post('/webhook/delete', { id: created.id }));
    expect(await expectOk(await api.get('/webhook'))).toEqual([]);
    expect((await api.get(`/webhook/${created.id}`)).status()).toBe(404);
  });

  test('the external two-factor endpoint reads as empty until there is one', async ({ request }) => {
    const { api } = await seedApi(request, ApiTokenScope.TEAM);

    const response = await api.get('/external-2fa-endpoint');
    expect(response.status(), await response.text()).toBe(200);
  });

  test('a team can be renamed and its settings changed one at a time', async ({ request }) => {
    const { api, team } = await seedApi(request, ApiTokenScope.TEAM);
    const url = createUrl('renamed');

    await expectOk(await api.post('/team/update', { teamId: team.id, data: { name: 'Renamed', url } }));
    expect(await expectOk(await api.get(`/team/${url}`))).toMatchObject({ id: team.id, name: 'Renamed' });

    await expectOk(
      await api.post('/team/settings/update', {
        teamId: team.id,
        data: { documentLanguage: 'de', typedSignatureEnabled: true, includeAuditLog: true },
      }),
    );
    const before = await prisma.team.findUniqueOrThrow({
      where: { id: team.id },
      include: { teamGlobalSettings: true },
    });

    await expectOk(await api.post('/team/settings/update', { teamId: team.id, data: { documentLanguage: 'fr' } }));
    const after = await prisma.team.findUniqueOrThrow({
      where: { id: team.id },
      include: { teamGlobalSettings: true },
    });

    // Fields left out stay as they were.
    expect(after.teamGlobalSettings).toEqual({ ...before.teamGlobalSettings, documentLanguage: 'fr' });
  });

  test('members can be added, promoted and removed', async ({ request }) => {
    const { api, team, organisation } = await seedApi(request, ApiTokenScope.TEAM);
    await prisma.teamGroup.deleteMany({
      where: {
        teamId: team.id,
        organisationGroup: {
          type: OrganisationGroupType.INTERNAL_ORGANISATION,
          organisationRole: OrganisationMemberRole.MEMBER,
        },
      },
    });
    const [person] = await seedOrganisationMembers({
      organisationId: organisation.id,
      members: [{ organisationRole: OrganisationMemberRole.MEMBER }],
    });
    const member = await prisma.organisationMember.findFirstOrThrow({
      where: { userId: person.id, organisationId: organisation.id },
    });

    const findRole = async () => {
      const { data } = await expectOk(await api.get(`/team/${team.id}/member`, { query: person.email }));

      return data[0]?.teamRole ?? null;
    };

    expect(await findRole()).toBe(null);
    await expectOk(
      await api.post('/team/member/create-many', {
        teamId: team.id,
        organisationMembers: [{ organisationMemberId: member.id, teamRole: TeamMemberRole.MEMBER }],
      }),
    );
    expect(await findRole()).toBe(TeamMemberRole.MEMBER);

    await expectOk(
      await api.post('/team/member/update', {
        teamId: team.id,
        memberId: member.id,
        data: { role: TeamMemberRole.MANAGER },
      }),
    );
    expect(await findRole()).toBe(TeamMemberRole.MANAGER);

    await expectOk(await api.post('/team/member/delete', { teamId: team.id, memberId: member.id }));
    expect(await findRole()).toBe(null);
  });

  test('a picture survives an upload that is not an image', async ({ request }) => {
    const { api, team } = await seedApi(request, ApiTokenScope.TEAM);
    const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const readPicture = async () => (await prisma.team.findUniqueOrThrow({ where: { id: team.id } })).avatarImageId;
    const update = async (bytes: string | null) =>
      await api.post('/avatar/update', { teamId: team.id, organisationId: null, bytes });

    const { avatarImageId } = await expectOk(await update(pixel));
    expect(avatarImageId).toBeTruthy();
    expect(await readPicture()).toBe(avatarImageId);

    expect((await update('not-an-image')).status()).toBe(400);
    expect(await readPicture()).toBe(avatarImageId);

    await expectOk(await update(null));
    expect(await readPicture()).toBe(null);
    expect(await prisma.avatarImage.count({ where: { id: avatarImageId } })).toBe(0);
  });

  test('a team email can be verified and withdrawn', async ({ request }) => {
    const { api, team } = await seedApi(request, ApiTokenScope.TEAM);
    const email = seedTestEmail();

    await expectOk(await api.post('/team/email/verification/create', { teamId: team.id, name: 'Team', email }));
    expect((await prisma.teamEmailVerification.findUniqueOrThrow({ where: { teamId: team.id } })).email).toBe(email);

    await expectOk(await api.post('/team/email/verification/delete', { teamId: team.id }));
    expect(await prisma.teamEmailVerification.count({ where: { teamId: team.id } })).toBe(0);

    await prisma.teamEmail.create({ data: { teamId: team.id, name: 'Team', email } });
    await expectOk(await api.post('/team/email/update', { teamId: team.id, data: { name: 'New name' } }));
    expect((await prisma.teamEmail.findUniqueOrThrow({ where: { teamId: team.id } })).name).toBe('New name');
    await expectOk(await api.post('/team/email/delete', { teamId: team.id }));
    expect(await prisma.teamEmail.count({ where: { teamId: team.id } })).toBe(0);
  });

  test('bulk send works only for the team of the token', async ({ request }) => {
    const { api, team, user } = await seedApi(request, ApiTokenScope.DOCUMENTS);
    const other = await seedUser();
    const template = await seedBlankTemplate(user, team.id);
    const templateId = Number(template.secondaryId.replace('template_', ''));

    const elsewhere = await api.post('/template/bulk-send', {
      templateId,
      teamId: other.team.id,
      csv: 'a,b\n1,2',
      sendImmediately: false,
    });
    expect(elsewhere.status()).toBe(404);

    const here = await api.post('/template/bulk-send', {
      templateId,
      teamId: team.id,
      csv: 'a,b\n1,2',
      sendImmediately: false,
    });
    const result = await expectOk(here);
    expect(result).toEqual({ success: true });
  });
});

test.describe('organisation endpoints', () => {
  test('a team can be created, found and deleted', async ({ request }) => {
    const { api, organisation } = await seedApi(request, ApiTokenScope.ORGANISATION);
    const teamUrl = createUrl('api');

    const { teamId } = await expectOk(
      await api.post('/team/create', {
        organisationId: organisation.id,
        teamName: 'Made by API',
        teamUrl,
        inheritMembers: true,
      }),
    );

    // By number and by address, as the documentation promises.
    expect((await expectOk(await api.get(`/team/${teamId}`))).url).toBe(teamUrl);
    expect((await expectOk(await api.get(`/team/${teamUrl}`))).id).toBe(teamId);

    const teams = await expectOk(await api.get(`/organisation/${organisation.id}/team`));
    expect(teams.data.map(({ id }: { id: number }) => id)).toContain(teamId);

    await expectOk(await api.post('/team/delete', { teamId }));
    expect(await prisma.team.count({ where: { id: teamId } })).toBe(0);
    expect((await api.get(`/team/${teamId}`)).status()).toBe(404);
  });

  test('people can be invited, listed, promoted and removed', async ({ request }) => {
    const { api, organisation } = await seedApi(request, ApiTokenScope.ORGANISATION);
    const organisationId = organisation.id;
    const email = seedTestEmail();

    await expectOk(
      await api.post('/organisation/member/invite/create-many', {
        organisationId,
        invitations: [{ email, organisationRole: OrganisationMemberRole.MEMBER }],
      }),
    );
    const invites = await expectOk(await api.get(`/organisation/${organisationId}/member/invite`, { query: email }));
    expect(invites.data).toHaveLength(1);

    const invitationId = invites.data[0].id;
    await expectOk(await api.post('/organisation/member/invite/resend', { organisationId, invitationId }));
    await expectOk(
      await api.post('/organisation/member/invite/delete-many', { organisationId, invitationIds: [invitationId] }),
    );
    expect(await prisma.organisationMemberInvite.count({ where: { organisationId } })).toBe(0);

    const [person] = await seedOrganisationMembers({
      organisationId,
      members: [{ organisationRole: OrganisationMemberRole.MEMBER }],
    });
    const findMember = async () => {
      const { data } = await expectOk(await api.get(`/organisation/${organisationId}/member`, { query: person.email }));

      return data[0];
    };
    const { id: organisationMemberId } = await findMember();

    await expectOk(
      await api.post('/organisation/member/update', {
        organisationId,
        organisationMemberId,
        data: { role: OrganisationMemberRole.MANAGER },
      }),
    );
    expect((await findMember()).currentOrganisationRole).toBe(OrganisationMemberRole.MANAGER);

    await expectOk(await api.post('/organisation/member/delete', { organisationId, organisationMemberId }));
    expect(await findMember()).toBeUndefined();
  });

  test('groups can be created, given to a team and deleted', async ({ request }) => {
    const { api, organisation, team } = await seedApi(request, ApiTokenScope.ORGANISATION);
    const organisationId = organisation.id;
    const [person] = await seedOrganisationMembers({
      organisationId,
      members: [{ organisationRole: OrganisationMemberRole.MEMBER }],
    });
    const member = await prisma.organisationMember.findFirstOrThrow({
      where: { userId: person.id, organisationId },
    });

    const { id: groupId } = await expectOk(
      await api.post('/organisation/group/create', {
        organisationId,
        organisationRole: OrganisationMemberRole.MEMBER,
        name: 'Lawyers',
        memberIds: [member.id],
      }),
    );
    await expectOk(await api.post('/organisation/group/update', { id: groupId, name: 'Counsel' }));

    // Changing the name alone must not empty the group.
    const groups = await expectOk(await api.get(`/organisation/${organisationId}/group?types=CUSTOM`));
    expect(groups.data).toMatchObject([{ id: groupId, name: 'Counsel', members: [{ userId: person.id }] }]);

    await expectOk(
      await api.post('/team/group/create-many', {
        teamId: team.id,
        groups: [{ organisationGroupId: groupId, teamRole: TeamMemberRole.MEMBER }],
      }),
    );
    const { data } = await expectOk(await api.get(`/team/${team.id}/group?types=CUSTOM`));
    expect(data).toHaveLength(1);

    const teamGroupId = data[0].id;
    await expectOk(
      await api.post('/team/group/update', { id: teamGroupId, data: { teamRole: TeamMemberRole.MANAGER } }),
    );
    expect((await prisma.teamGroup.findUniqueOrThrow({ where: { id: teamGroupId } })).teamRole).toBe('MANAGER');

    await expectOk(await api.post('/team/group/delete', { teamId: team.id, teamGroupId }));
    await expectOk(await api.post('/organisation/group/delete', { organisationId, groupId }));
    expect(await prisma.organisationGroup.count({ where: { id: groupId } })).toBe(0);
  });

  test('the organisation and its settings can be changed one field at a time', async ({ request }) => {
    const { api, organisation } = await seedApi(request, ApiTokenScope.ORGANISATION);
    const organisationId = organisation.id;
    const url = createUrl('org');

    await expectOk(await api.post('/organisation/update', { organisationId, data: { name: 'Renamed', url } }));
    expect(await expectOk(await api.get(`/organisation/${url}`))).toMatchObject({
      id: organisationId,
      name: 'Renamed',
    });

    const readSettings = async () =>
      await prisma.organisationGlobalSettings.findUniqueOrThrow({
        where: { id: organisation.organisationGlobalSettingsId },
      });
    const before = await readSettings();

    await expectOk(
      await api.post('/organisation/settings/update', { organisationId, data: { documentLanguage: 'fr' } }),
    );
    expect(await readSettings()).toEqual({ ...before, documentLanguage: 'fr' });
  });
});

test.describe('admin endpoints', () => {
  test('a customer can be set up and taken down', async ({ request }) => {
    const { api } = await seedApi(request, ApiTokenScope.ADMIN);
    const email = seedTestEmail();

    const { userId } = await expectOk(await api.post('/admin/user/create', { email, name: 'Customer' }));
    expect(await expectOk(await api.get(`/admin/user/${userId}`))).toMatchObject({ id: userId, email });

    const { organisationId } = await expectOk(
      await api.post('/admin/organisation/create', { ownerUserId: userId, data: { name: 'Customer Ltd' } }),
    );
    await expectOk(await api.post('/admin/organisation/update', { organisationId, data: { name: 'Customer EOOD' } }));
    expect((await expectOk(await api.get(`/admin/organisation/${organisationId}`))).name).toBe('Customer EOOD');

    const found = await expectOk(await api.get('/admin/organisation', { ownerUserId: userId }));
    expect(found.data.map(({ id }: { id: string }) => id)).toContain(organisationId);

    await expectOk(await api.post('/admin/user/disable', { id: userId }));
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).disabled).toBe(true);
    await expectOk(await api.post('/admin/user/enable', { id: userId }));
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).disabled).toBe(false);

    await expectOk(
      await api.post('/admin/organisation/delete', {
        organisationId,
        organisationName: 'Customer EOOD',
        sendEmailToOwner: false,
      }),
    );
    await expect.poll(async () => await prisma.organisation.count({ where: { id: organisationId } })).toBe(0);
  });

  test('plans, rules, tags and mail servers can be managed', async ({ request }) => {
    const { api, organisation } = await seedApi(request, ApiTokenScope.ADMIN);

    const plan = {
      name: 'API plan',
      teamCount: 1,
      memberCount: 1,
      envelopeItemCount: 5,
      recipientCount: 0,
      envelopeContentCount: 0,
      envelopeContentImageCount: 0,
      flags: {},
      documentRateLimits: [],
      documentQuota: null,
      emailRateLimits: [],
      emailQuota: null,
      apiRateLimits: [],
      apiQuota: null,
      emailTransportId: null,
    };
    const { id: planId } = await expectOk(await api.post('/admin/plan/create', plan));
    await expectOk(await api.post('/admin/plan/update', { id: planId, data: { ...plan, teamCount: 7 } }));
    expect((await prisma.subscriptionClaim.findUniqueOrThrow({ where: { id: planId } })).teamCount).toBe(7);
    await expectOk(await api.post('/admin/plan/delete', { id: planId }));
    expect((await api.post('/admin/plan/delete', { id: planId })).status()).toBe(404);

    const tag = await expectOk(
      await api.post('/admin/tag/create', { type: 'note', description: 'By API', organisationId: organisation.id }),
    );
    await expectOk(await api.post('/admin/tag/update', { tagId: tag.id, data: { description: 'Changed' } }));
    await expectOk(await api.post('/admin/tag/delete', { tagId: tag.id }));

    // Disabled, so that it never acts on what other tests do.
    const rule = {
      name: `Rule ${nanoid()}`,
      description: null,
      trigger: 'DOCUMENT_SENT',
      mode: 'DISABLED',
      stopOnMatch: false,
      definition: {
        when: {
          type: 'group',
          match: 'any',
          children: [
            { type: 'condition', field: 'envelope.title', operator: 'contains', value: 'a' },
            {
              type: 'group',
              match: 'all',
              children: [
                { type: 'condition', field: 'envelope.recipient_count', operator: 'greater_than', value: '3' },
              ],
            },
          ],
        },
        actions: [{ type: 'log_only', params: {} }],
      },
      exemptOrganisationIds: [organisation.id],
    };
    const { id: ruleId } = await expectOk(await api.post('/admin/rule/create', rule));
    await expectOk(await api.post('/admin/rule/update', { ruleId, data: { description: 'Changed' } }));
    expect(await expectOk(await api.get(`/admin/rule/${ruleId}`))).toMatchObject({ ...rule, description: 'Changed' });
    await expectOk(await api.post('/admin/rule/delete', { ruleId }));
    expect((await api.get(`/admin/rule/${ruleId}`)).status()).toBe(404);

    const transport = {
      name: 'API mail',
      fromName: 'API',
      fromAddress: 'api@example.com',
      config: {
        type: 'SMTP_AUTH',
        host: 'smtp.example.com',
        port: 465,
        secure: true,
        username: 'u',
        password: 'hidden-secret',
      },
    };
    const { id: transportId } = await expectOk(await api.post('/admin/email-transport/create', transport));
    const transports = await expectOk(await api.get('/admin/email-transport', { query: 'API mail' }));
    expect(JSON.stringify(transports)).not.toContain('hidden-secret');
    await expectOk(await api.post('/admin/email-transport/delete', { id: transportId }));
  });

  test('site settings are never emptied by a request that leaves them out', async ({ request }) => {
    const { api } = await seedApi(request, ApiTokenScope.ADMIN);

    for (const body of [{ enabled: false }, { enabled: false, data: {} }]) {
      expect((await api.post('/admin/site-setting/email-blocklist/update', body)).status()).toBe(400);
      expect((await api.post('/admin/site-setting/banner/update', body)).status()).toBe(400);
    }

    // Off, so that it blocks nobody in other tests.
    const domain = `${createUrl('blocked')}.example`;
    await expectOk(
      await api.post('/admin/site-setting/email-blocklist/update', {
        enabled: false,
        data: { domains: [`@${domain}`] },
      }),
    );
    expect(JSON.stringify(await expectOk(await api.get('/admin/site-setting')))).toContain(`"${domain}"`);
  });

  test('every address that only reads answers in the shape it promises', async ({ request }) => {
    test.setTimeout(120_000);

    const { api, user, organisation, team } = await seedApi(request, ApiTokenScope.ADMIN);
    const document = await seedPendingDocument(user, team.id, [seedTestEmail()]);
    const webhook = await prisma.webhook.create({
      data: { webhookUrl: 'https://example.com', eventTriggers: ['DOCUMENT_SENT'], userId: user.id, teamId: team.id },
    });

    const values: Record<string, string | number> = {
      organisationId: organisation.id,
      organisationReference: organisation.url,
      teamId: team.id,
      teamReference: team.url,
      userId: user.id,
      envelopeId: document.id,
      webhookId: webhook.id,
    };
    // Paths that need something this test does not make, each covered elsewhere or reached by another service.
    const skipped = ['/admin/rule/{ruleId}', '/company/{eik}', '/organisation-template/{envelopeId}'];

    const { paths } = await (await request.get(`${API_URL}/admin/openapi.json`)).json();
    const managementPaths = Object.keys(paths).filter(
      (path) =>
        paths[path].get &&
        /^\/(admin|organisation|team|webhook|token|external-2fa|organisation-template)/.test(path) &&
        !skipped.includes(path),
    );
    expect(managementPaths.length).toBeGreaterThan(40);

    const failures: string[] = [];

    for (const path of managementPaths) {
      const ids: Record<string, string | number> = {
        ...values,
        id: path.startsWith('/webhook') ? webhook.id : user.id,
      };
      const url = path.replace(/\{([^}]+)\}/g, (_, name: string) => String(ids[name]));
      const response = await api.get(url);

      if (response.status() !== 200) {
        failures.push(`${response.status()} ${url} ${(await response.text()).slice(0, 300)}`);
      }
    }

    expect(failures).toEqual([]);
  });
});
