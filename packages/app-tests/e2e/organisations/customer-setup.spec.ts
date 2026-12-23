import type { Server } from 'node:http';
import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { nanoid } from '@documenso/lib/universal/id';
import { env } from '@documenso/lib/utils/env';
import { mapSecondaryIdToTemplateId } from '@documenso/lib/utils/envelope';
import { prisma } from '@documenso/prisma';
import { seedPendingDocument } from '@documenso/prisma/seed/documents';
import { seedDirectTemplate } from '@documenso/prisma/seed/templates';
import { seedUser } from '@documenso/prisma/seed/users';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';
import { FolderType } from '@prisma/client';
import SuperJSON from 'superjson';

import { WEBAPP_ORIGIN_HEADERS } from '../fixtures/authentication';
import { hasFakeSignIn, STAFF_DOMAIN, signInAs, startFakeSignIn } from '../fixtures/fake-sign-in';

const BASE_URL = NEXT_PUBLIC_WEBAPP_URL();

// Setups stay in the database, so two runs must not get the same numbers.
let lastId = Math.floor(Math.random() * 2_000_000_000);

const newId = () => {
  lastId += 1;

  return lastId;
};

const newEmail = (name = 'person') => `${name}-${nanoid()}@client.test`.toLowerCase();

type Overrides = {
  app?: string;
  status?: string;
  customerId?: number;
  name?: string;
  venue?: string;
  email?: string;
  seats?: number;
};

const wantedSetup = (id: number, overrides: Overrides = {}) => ({
  app: overrides.app ?? 'aftersign',
  status: overrides.status ?? 'active',
  customer: {
    id: overrides.customerId ?? id,
    name: overrides.name ?? 'Морска звезда ООД',
    country: 'BG',
    organization: null,
  },
  venue: {
    id,
    name: overrides.venue ?? 'Хотел Морска звезда',
    first: true,
  },
  addresses: [],
  oldAddresses: [],
  ownDomain: null,
  shareGuests: false,
  language: 'bg',
  admin: {
    email: overrides.email ?? newEmail('admin'),
    name: 'Мария Петрова',
  },
  seats: overrides.seats ?? 2,
});

const putSetup = async (
  request: APIRequestContext,
  id: number | string,
  data: unknown,
  key = env('MAO_SETUP_KEY') ?? '',
) => {
  const response = await request.put(`${BASE_URL}/api/aftersign/setups/${id}`, {
    headers: {
      authorization: `Bearer ${key}`,
    },
    data,
  });

  return { status: response.status(), body: await response.json() };
};

const findOrganisation = async (customerId: number) => {
  const customer = await prisma.aftersignCustomer.findUnique({
    where: {
      id: customerId,
    },
    include: {
      setups: {
        include: {
          team: true,
        },
      },
      organisation: {
        include: {
          organisationClaim: true,
          owner: true,
          teams: true,
          members: {
            include: {
              user: true,
              organisationGroupMembers: {
                include: {
                  group: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!customer) {
    throw new Error(`Customer ${customerId} has no organisation`);
  }

  return customer;
};

const mutate = async (page: Page, path: string, input: unknown, teamId?: number) => {
  const response = await page.request.post(`${BASE_URL}/api/trpc/${path}`, {
    headers: {
      ...WEBAPP_ORIGIN_HEADERS,
      'content-type': 'application/json',
      ...(teamId ? { 'x-team-id': String(teamId) } : {}),
    },
    data: SuperJSON.stringify(input),
  });

  const text = await response.text();

  return { status: response.status(), code: /"code":"([A-Z_]+)"/.exec(text)?.[1] ?? '', text };
};

const invite = async (page: Page, organisationId: string, emails: string[]) => {
  return await mutate(page, 'organisation.member.invite.createMany', {
    organisationId,
    invitations: emails.map((email) => ({ email, organisationRole: 'MEMBER' })),
  });
};

const findInvite = async (email: string) => {
  return await prisma.organisationMemberInvite.findFirstOrThrow({
    where: {
      email,
    },
  });
};

test.describe.configure({ mode: 'serial' });

test.skip(!hasFakeSignIn() || !env('MAO_SETUP_KEY'), 'needs the settings under "Customer setups" in the README');

let signInServer: Server;

test.beforeAll(async () => {
  signInServer = await startFakeSignIn();
});

test.afterAll(() => {
  signInServer?.close();
});

test('[CUSTOMER_SETUP]: only the portal can call it, and only with a complete body', async ({ request }) => {
  const id = newId();

  expect((await putSetup(request, id, wantedSetup(id), 'wrong')).status).toBe(401);
  expect((await putSetup(request, 'abc', wantedSetup(id))).status).toBe(400);
  expect((await putSetup(request, id, wantedSetup(id, { app: 'aftertime' }))).status).toBe(400);
  expect((await putSetup(request, id, wantedSetup(id, { email: 'nobody' }))).status).toBe(400);
  expect((await putSetup(request, id, { status: 'active' })).body.error).toContain('app');

  expect(
    await prisma.aftersignCustomer.count({
      where: {
        id,
      },
    }),
  ).toBe(0);
});

test('[CUSTOMER_SETUP]: a repeat changes nothing the customer did since', async ({ request }) => {
  const id = newId();
  const wanted = wantedSetup(id);

  const [first, second] = await Promise.all([putSetup(request, id, wanted), putSetup(request, id, wanted)]);

  expect(first.status).toBe(200);
  expect(second.body).toEqual(first.body);

  const { organisation } = await findOrganisation(id);

  expect(first.body).toEqual({
    app: true,
    signin: true,
    tenant: organisation.id,
    url: `${BASE_URL}/t/place-${id}/documents`,
  });
  expect(organisation.name).toBe('Морска звезда ООД');
  expect(organisation.teams.map((team) => team.name)).toEqual(['Хотел Морска звезда']);
  expect(organisation.organisationClaim.memberCount).toBe(2);
  expect(organisation.members).toHaveLength(1);
  expect(organisation.owner.email).toBe(wanted.admin.email);
  expect(organisation.owner.password).toBeNull();

  await prisma.organisation.update({
    where: {
      id: organisation.id,
    },
    data: {
      name: 'Ново име',
    },
  });

  await prisma.team.delete({
    where: {
      id: organisation.teams[0].id,
    },
  });

  expect((await putSetup(request, id, { ...wanted, seats: 5 })).status).toBe(200);

  const after = await findOrganisation(id);

  expect(after.organisation.name).toBe('Ново име');
  expect(after.organisation.teams).toHaveLength(0);
  expect(after.organisation.organisationClaim.memberCount).toBe(5);
});

test('[CUSTOMER_SETUP]: venues of one customer share an organisation and add up their seats', async ({ request }) => {
  const [first, second, stranger] = [newId(), newId(), newId()];
  const email = newEmail('admin');

  await Promise.all([
    putSetup(request, first, wantedSetup(first, { customerId: first, email, venue: 'Бар', seats: 3 })),
    putSetup(request, second, wantedSetup(second, { customerId: first, email, venue: 'Плаж', seats: 0 })),
  ]);

  const both = await findOrganisation(first);

  expect(both.organisation.teams.map((team) => team.name).sort()).toEqual(['Бар', 'Плаж']);
  expect(both.organisation.organisationClaim.memberCount).toBe(3);

  // Zero would read as "unlimited".
  await putSetup(request, first, wantedSetup(first, { customerId: first, email, status: 'stopped' }));

  expect((await findOrganisation(first)).organisation.organisationClaim.memberCount).toBe(1);

  const moved = await putSetup(request, first, wantedSetup(first, { customerId: stranger, email }));

  expect(moved.status).toBe(409);
});

test('[CUSTOMER_SETUP]: a stop for a setup never seen creates nothing', async ({ request }) => {
  const id = newId();
  const wanted = wantedSetup(id, { status: 'stopped' });

  expect((await putSetup(request, id, wanted)).body).toEqual({ app: false, signin: false });
  expect(
    await prisma.user.count({
      where: {
        email: wanted.admin.email,
      },
    }),
  ).toBe(0);
});

test("[CUSTOMER_SETUP]: someone else's team at the same address is left alone", async ({ request }) => {
  const id = newId();
  const { team, organisation } = await seedUser();

  await prisma.team.update({
    where: {
      id: team.id,
    },
    data: {
      url: `place-${id}`,
    },
  });

  const { status, body } = await putSetup(request, id, wantedSetup(id));

  expect(status).toBe(200);
  expect(body.url).toMatch(new RegExp(`/t/place-${id}-[0-9a-f]{8}/documents$`));
  expect(body.tenant).not.toBe(organisation.id);
});

test('[CUSTOMER_SETUP]: a new admin takes over, and the old one can then be removed', async ({ request }) => {
  const id = newId();
  const wanted = wantedSetup(id);

  await putSetup(request, id, wanted);

  const next = newEmail('next');

  await putSetup(request, id, { ...wanted, admin: { email: next, name: 'Иван' } });

  const { organisation } = await findOrganisation(id);

  expect(organisation.owner.email).toBe(next);
  expect(organisation.members.map((member) => member.user.email).sort()).toEqual([wanted.admin.email, next].sort());
  expect(
    organisation.members.every((member) =>
      member.organisationGroupMembers.some(({ group }) => group.organisationRole === 'ADMIN'),
    ),
  ).toBe(true);
});

test('[CUSTOMER_SETUP]: a new admin takes the seat of the old one when no seat is free', async ({ request }) => {
  const [first, second] = [newId(), newId()];
  const [email, next, last] = [newEmail('admin'), newEmail('next'), newEmail('last')];

  const people = async () => {
    const { organisation } = await findOrganisation(first);

    return [organisation.owner.email, organisation.members.map((member) => member.user.email).sort()];
  };

  await putSetup(request, first, wantedSetup(first, { email, seats: 1 }));

  const { organisation, setups } = await findOrganisation(first);
  const document = await seedPendingDocument(organisation.owner, setups[0].teamId ?? 0, ['signer@client.test']);

  // Still named for the first venue, so nothing is taken from them.
  await putSetup(request, second, wantedSetup(second, { customerId: first, email, seats: 0 }));
  await putSetup(request, second, wantedSetup(second, { customerId: first, email: next, seats: 0 }));
  expect(await people()).toEqual([email, [email, next].sort()]);

  await putSetup(request, second, wantedSetup(second, { customerId: first, email: last, seats: 0 }));
  await putSetup(request, first, wantedSetup(first, { email: last, seats: 1 }));
  expect(await people()).toEqual([last, [last]]);

  const { user } = await prisma.envelope.findUniqueOrThrow({
    where: {
      id: document.id,
    },
    include: {
      user: true,
    },
  });

  expect(user.email).toBe(last);
});

test('[CUSTOMER_SETUP]: a burst of calls for one customer does not block the others', async ({ request }) => {
  const id = newId();
  const email = newEmail('admin');

  const burst = Array.from({ length: 80 }, async (_, index) =>
    putSetup(request, id + index, wantedSetup(id + index, { customerId: id, email, seats: 1 })),
  );

  lastId += burst.length;

  const other = newId();

  expect((await putSetup(request, other, wantedSetup(other))).status).toBe(200);
  expect((await Promise.all(burst)).every(({ status }) => status === 200)).toBe(true);
  expect((await findOrganisation(id)).organisation.organisationClaim.memberCount).toBe(80);
});

test('[CUSTOMER_SIGN_IN]: buyers come into their own organisation and nowhere else', async ({ page, request }) => {
  const workspaceOwner = await seedUser();
  const workspaceUrl = env('NEXT_PRIVATE_WORKSPACE_ORG_URL') || 'aftergroup';

  const workspace =
    (await prisma.organisation.findUnique({
      where: {
        url: workspaceUrl,
      },
    })) ??
    (await prisma.organisation.update({
      where: {
        id: workspaceOwner.organisation.id,
      },
      data: {
        url: workspaceUrl,
      },
    }));

  const organisationsOf = async (email: string) => {
    const memberships = await prisma.organisationMember.findMany({
      where: {
        user: {
          email,
        },
      },
    });

    return memberships.map((membership) => membership.organisationId);
  };

  const stranger = newEmail('stranger');

  await signInAs(page, stranger);
  await expect(page).toHaveURL(/signin\?error=SIGNIN_NOT_ALLOWED/);

  const staff = `staff-${nanoid()}@${STAFF_DOMAIN}`.toLowerCase();

  await signInAs(page, staff);
  await expect(page).not.toHaveURL(/signin/);
  expect(await organisationsOf(staff)).toContain(workspace.id);

  const id = newId();
  const wanted = wantedSetup(id);
  const { body } = await putSetup(request, id, wanted);

  await signInAs(page, wanted.admin.email);
  await expect(page).toHaveURL(new RegExp(`/t/place-${id}/documents`));
  expect(await organisationsOf(wanted.admin.email)).toEqual([body.tenant]);

  // Their own organisation would have no seat limit and no subscription.
  expect((await mutate(page, 'organisation.create', { name: 'Free of charge' })).code).toBe('FORBIDDEN');
  expect((await mutate(page, 'organisation.delete', { organisationId: body.tenant })).code).toBe('FORBIDDEN');
  expect((await mutate(page, 'profile.deleteAccount', undefined)).status).toBe(400);
  expect(await organisationsOf(wanted.admin.email)).toEqual([body.tenant]);
});

test("[CUSTOMER_SIGN_IN]: a customer's invitation opens neither our workspace nor a free organisation", async ({
  page,
  request,
}) => {
  const id = newId();
  const wanted = wantedSetup(id, { seats: 5 });
  const { body } = await putSetup(request, id, wanted);

  // Our colleague, until the access check stops letting them in.
  const [colleague, left, guest] = [`left-${nanoid()}@${STAFF_DOMAIN}`.toLowerCase(), newEmail('left'), newEmail()];

  await signInAs(page, colleague);
  await prisma.user.update({
    where: {
      email: colleague,
    },
    data: {
      email: left,
    },
  });

  await signInAs(page, wanted.admin.email);
  expect((await invite(page, body.tenant, [left, guest])).status).toBe(200);

  await signInAs(page, left, '/', colleague);
  await expect(page).toHaveURL(/signin\?error=SIGNIN_NOT_ALLOWED/);

  await signInAs(page, left);
  await expect(page).toHaveURL(/signin\?error=SIGNIN_NOT_ALLOWED/);

  await signInAs(page, guest);
  expect((await mutate(page, 'organisation.create', { name: 'Free of charge' })).code).toBe('FORBIDDEN');
});

test('[CUSTOMER_SIGN_IN]: people keep what was bought after they change their email', async ({ page, request }) => {
  const id = newId();
  const wanted = wantedSetup(id);
  const [account, changed] = [wanted.admin.email, newEmail('changed')];

  const { body } = await putSetup(request, id, wanted);

  await signInAs(page, account);
  await signInAs(page, changed, '/', account);
  await expect(page).toHaveURL(new RegExp(`/t/place-${id}/documents`));

  // The portal learns the new email before or after they use it, and knows nothing of the account behind it.
  await putSetup(request, id, { ...wanted, admin: { email: changed, name: 'Мария' } });
  await signInAs(page, changed, '/', account);
  await expect(page).toHaveURL(new RegExp(`/t/place-${id}/documents`));

  const { organisation } = await findOrganisation(id);

  expect(organisation.id).toBe(body.tenant);
  expect(organisation.owner.email).toBe(account);
  expect(organisation.members.map((member) => member.user.email)).toEqual([account]);
});

test('[CUSTOMER_SIGN_IN]: an old account with capital letters is not doubled', async ({ request }) => {
  const id = newId();
  const { user } = await seedUser();
  const email = `Old_${nanoid()}@Client.test`;

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      email,
    },
  });

  await putSetup(request, id, wantedSetup(id, { email: email.toLowerCase() }));

  expect((await findOrganisation(id)).organisation.ownerUserId).toBe(user.id);
});

test('[CUSTOMER_SEATS]: an invited colleague signs in, and seats run out', async ({ page, request }) => {
  const id = newId();
  const wanted = wantedSetup(id, { seats: 2 });
  const { body } = await putSetup(request, id, wanted);
  const [colleague, extra] = [newEmail('colleague'), newEmail('extra')];

  await signInAs(page, wanted.admin.email);

  expect((await invite(page, body.tenant, [colleague, extra])).code).toBe('LIMIT_EXCEEDED');
  expect((await invite(page, body.tenant, [colleague])).status).toBe(200);
  expect((await invite(page, body.tenant, [extra])).code).toBe('LIMIT_EXCEEDED');

  await putSetup(request, id, { ...wanted, seats: 3 });
  expect((await invite(page, body.tenant, [extra])).status).toBe(200);
  await putSetup(request, id, { ...wanted, seats: 2 });

  const { token } = await findInvite(colleague);

  await page.context().clearCookies();
  await page.goto(`${BASE_URL}/organisation/invite/${token}`);
  await expect(page.getByRole('main').getByRole('link')).toHaveAttribute('href', /^\/signin\?returnTo=/);

  // Someone else is signed in on this computer.
  await signInAs(page, wanted.admin.email);
  await page.goto(`${BASE_URL}/organisation/invite/${token}`);
  await page.getByRole('main').getByRole('link').click();
  await expect(page).toHaveURL(/\/signin\?returnTo=/);

  await signInAs(page, colleague, `/organisation/invite/${token}`);
  await page.getByRole('main').getByRole('button').last().click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/accepted|приета/i);

  await signInAs(page, extra);
  expect(
    (await mutate(page, 'organisation.member.invite.accept', { token: (await findInvite(extra)).token })).code,
  ).toBe('LIMIT_EXCEEDED');

  const members = (await findOrganisation(id)).organisation.members.map((member) => member.user.email);

  expect(members.sort()).toEqual([wanted.admin.email, colleague].sort());
});

test('[CUSTOMER_STOP]: after a stop people can read but change nothing, until it runs again', async ({
  page,
  request,
}) => {
  const id = newId();
  const wanted = wantedSetup(id);
  const { body } = await putSetup(request, id, wanted);
  const { organisation } = await findOrganisation(id);
  const teamId = organisation.teams[0].id;

  const document = await seedPendingDocument(organisation.owner, teamId, ['signer@client.test']);
  const template = await seedDirectTemplate({ title: 'Шаблон', userId: organisation.ownerUserId, teamId });

  const createFolder = async () =>
    mutate(page, 'folder.createFolder', { name: 'Договори', type: FolderType.DOCUMENT }, teamId);
  const rename = async (name: string) =>
    mutate(page, 'organisation.update', { organisationId: organisation.id, data: { name, url: organisation.url } });
  const useDirectTemplate = async () =>
    mutate(page, 'template.createDocumentFromDirectTemplate', {
      directRecipientName: 'Гост',
      directRecipientEmail: 'guest@client.test',
      directTemplateToken: template.directLink?.token ?? '',
      signedFieldValues: [
        {
          token: template.recipients[0].token,
          fieldId: template.fields[0].id,
          value: 'Гост',
        },
      ],
      templateUpdatedAt: template.updatedAt,
    });
  const apiV2 = async (token: string) =>
    request.post(`${BASE_URL}/api/v2/template/direct/delete`, {
      headers: {
        authorization: token,
      },
      data: {
        templateId: mapSecondaryIdToTemplateId(template.secondaryId),
      },
    });
  const apiV1 = async (token: string) =>
    request.delete(`${BASE_URL}/api/v1/templates/999999999`, {
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

  const changePicture = async () =>
    mutate(page, 'profile.setProfileImage', { bytes: null, teamId: null, organisationId: organisation.id });
  const detectFields = async () =>
    page.request.post(`${BASE_URL}/api/ai/detect-fields`, {
      headers: WEBAPP_ORIGIN_HEADERS,
      data: {
        envelopeId: document.id,
        teamId,
      },
    });
  const addWebhook = async (token: string) =>
    request.post(`${BASE_URL}/api/v1/zapier/subscribe`, {
      headers: {
        authorization: token,
      },
      data: {
        webhookUrl: 'https://example.com/hook',
        eventTrigger: 'DOCUMENT_CREATED',
      },
    });

  await signInAs(page, wanted.admin.email);

  const created = await mutate(page, 'apiToken.create', { teamId, tokenName: 'test', expirationDate: null });
  const token = /api_[a-z0-9]+/i.exec(created.text)?.[0] ?? '';

  expect((await createFolder()).status).toBe(200);
  expect((await rename('Преди')).status).toBe(200);

  await putSetup(request, id, { ...wanted, status: 'stopped' });

  expect((await createFolder()).code).toBe('SETUP_STOPPED');
  expect((await rename('След')).code).toBe('SETUP_STOPPED');
  expect((await invite(page, body.tenant, [newEmail()])).code).toBe('SETUP_STOPPED');
  expect((await useDirectTemplate()).code).toBe('SETUP_STOPPED');
  expect((await changePicture()).code).toBe('SETUP_STOPPED');
  expect((await detectFields()).status()).toBe(403);
  expect(await (await addWebhook(token)).text()).toContain('subscription is stopped');
  expect((await apiV2(token)).status()).toBe(403);
  expect((await apiV1(token)).status()).toBe(403);

  await signInAs(page, wanted.admin.email);
  await expect(page.getByRole('status').first()).toContainText(/subscription is stopped|Абонаментът е спрян/);
  await expect(
    page.getByRole('main').getByRole('button', { name: /subscription is stopped|Абонаментът е спрян/ }),
  ).toBeVisible();
  await expect(page.getByText(document.title)).toBeVisible();

  const documents = await request.get(`${BASE_URL}/api/v1/documents`, {
    headers: {
      authorization: `Bearer ${token}`,
    },
  });

  expect(documents.status()).toBe(200);

  const signing = await page.goto(`${BASE_URL}/sign/${document.recipients[0].token}`);

  expect(signing?.status()).toBe(200);

  await putSetup(request, id, wanted);
  await signInAs(page, wanted.admin.email);
  expect((await createFolder()).status).toBe(200);
  expect((await changePicture()).status).toBe(200);
  expect((await useDirectTemplate()).status).toBe(200);
  expect((await apiV1(token)).status()).toBe(404);
});

test('[CUSTOMER_STOP]: one stopped venue does not stop the others', async ({ page, request }) => {
  const [first, second] = [newId(), newId()];
  const email = newEmail('admin');

  await putSetup(request, first, wantedSetup(first, { customerId: first, email }));
  await putSetup(request, second, wantedSetup(second, { customerId: first, email }));
  await putSetup(request, second, wantedSetup(second, { customerId: first, email, status: 'stopped' }));

  const { setups } = await findOrganisation(first);
  const teamOf = (id: number) => setups.find((setup) => setup.id === id)?.teamId ?? 0;
  const folder = { name: 'Договори', type: FolderType.DOCUMENT };

  await signInAs(page, email);

  expect((await mutate(page, 'folder.createFolder', folder, teamOf(first))).status).toBe(200);
  expect((await mutate(page, 'folder.createFolder', folder, teamOf(second))).code).toBe('SETUP_STOPPED');
});
