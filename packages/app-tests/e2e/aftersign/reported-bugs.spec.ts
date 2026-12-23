import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { prisma } from '@documenso/prisma';
import { seedPendingDocument } from '@documenso/prisma/seed/documents';
import { seedUser } from '@documenso/prisma/seed/users';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { ReadStatus } from '@prisma/client';

import { apiSignin } from '../fixtures/authentication';

/**
 * Bugs that the Aftersign how-to lessons ran into (QA Incidents 76 to 80, 91 and 92).
 */

const TITLE = 'Reported bugs document';
const ORGANISATION_SESSION_URL = /organisation\.internal\.getOrganisationSession/;

const useBulgarian = async (context: BrowserContext) => {
  // The value that the app itself writes: base64 of the JSON string "bg".
  const value = encodeURIComponent(Buffer.from(JSON.stringify('bg')).toString('base64'));

  await context.addCookies([{ name: 'lang', value, url: NEXT_PUBLIC_WEBAPP_URL() }]);
};

const seedAndSignin = async (page: Page, options: { emailFailed?: boolean } = {}) => {
  const { user, team } = await seedUser();

  const document = await seedPendingDocument(user, team.id, ['signer@documenso.com'], {
    createDocumentOptions: { title: TITLE },
  });

  if (options.emailFailed) {
    await prisma.recipient.updateMany({
      where: { envelopeId: document.id },
      data: { emailFailedAt: new Date(), readStatus: ReadStatus.NOT_OPENED },
    });
  }

  const documentsPath = `/t/${team.url}/documents`;

  await apiSignin({ page, email: user.email, redirectPath: documentsPath });

  await expect(page.getByRole('link', { name: TITLE })).toBeVisible();

  return { user, team, document, documentsPath };
};

/** Fires the background refresh that runs whenever the window gets focus, and waits for its answer. */
const refreshSession = async (page: Page) => {
  const refreshed = page.waitForResponse(ORGANISATION_SESSION_URL);

  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await refreshed;
  await page.waitForTimeout(500);
};

test('[AFTERSIGN]: one failed session request does not lose the team', async ({ page }) => {
  await seedAndSignin(page);

  await page.route(ORGANISATION_SESSION_URL, async (route) => {
    await route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"Too many requests"}' });
  });

  await refreshSession(page);

  await expect(page.getByRole('link', { name: TITLE })).toBeVisible();
  await expect(page.getByText('404')).not.toBeVisible();
});

test('[AFTERSIGN]: the row menu survives a session refresh and names the cancel action', async ({ page }) => {
  await seedAndSignin(page);

  // Let the refreshes of the page load itself finish, so only the one below can close the menu.
  await page.waitForLoadState('networkidle');
  await page.getByTestId('document-table-action-btn').click();
  await expect(page.getByRole('menu')).toBeVisible();

  await refreshSession(page);

  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Cancel document', exact: true })).toBeVisible();
});

test('[AFTERSIGN]: the menu closes together with the resend dialog', async ({ page }) => {
  const { document, documentsPath } = await seedAndSignin(page);

  await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}${documentsPath}/${document.id}`);

  for (const testId of ['document-page-view-action-btn', 'document-table-action-btn']) {
    if (testId === 'document-table-action-btn') {
      await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}${documentsPath}`);
    }

    await page.waitForLoadState('networkidle');
    await page.getByTestId(testId).click();
    await page.getByRole('menuitem', { name: 'Resend' }).click();
    await page.getByRole('dialog').getByRole('checkbox').first().click();
    await page.getByRole('button', { name: 'Send reminder' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('menu')).toHaveCount(0);

    // Radix blocks clicks on the page while a menu is open. Make sure the block is gone too.
    await expect.poll(async () => page.evaluate(() => document.body.style.pointerEvents)).not.toBe('none');
  }
});

test('[AFTERSIGN]: an email that was not delivered shows in the list and on the document', async ({ page }) => {
  const { document, documentsPath } = await seedAndSignin(page, { emailFailed: true });

  await expect(page.getByRole('row', { name: TITLE }).getByText('Email not delivered')).toBeVisible();

  await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}${documentsPath}/${document.id}`);

  // Once in the page header and once next to the recipient.
  await expect(page.getByText('Email not delivered')).toHaveCount(2);
  await expect(page.getByText('Email not delivered').first()).toBeInViewport();
});

test('[AFTERSIGN]: dates and sign-in errors are Bulgarian on Bulgarian pages', async ({ page, context }) => {
  await useBulgarian(context);

  await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}/signin`);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Вход', exact: true }).click();

  await expect(page.getByText('Невалиден имейл адрес')).toBeVisible();
  await expect(page.getByText('Трябва да е поне 6 знака')).toBeVisible();

  const { document, documentsPath } = await seedAndSignin(page);

  await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}${documentsPath}/${document.id}`);

  await expect(page.getByRole('listitem').filter({ hasText: 'Създаден' }).first()).toContainText(
    /\d{1,2} [а-я]+ \d{4}/,
  );
});

test('[AFTERSIGN]: a refused address stays flagged until it changes or the document is opened', async ({ page }) => {
  const { user, team } = await seedUser();
  const document = await seedPendingDocument(user, team.id, ['one@documenso.com', 'two@documenso.com']);
  const [one, two] = document.recipients;

  // The seed fills in a field, and a recipient who did that can't be edited.
  await prisma.field.updateMany({ where: { envelopeId: document.id }, data: { inserted: false } });

  const getFailedIds = async () => {
    const failed = await prisma.recipient.findMany({
      where: { envelopeId: document.id, emailFailedAt: { not: null } },
      orderBy: { id: 'asc' },
    });

    return failed.map((recipient) => recipient.id);
  };

  const flagAll = async () =>
    prisma.recipient.updateMany({ where: { envelopeId: document.id }, data: { emailFailedAt: new Date() } });

  const post = async (path: string, json: unknown) => {
    const response = await page.request.post(`${NEXT_PUBLIC_WEBAPP_URL()}/api/trpc/${path}`, {
      headers: { origin: NEXT_PUBLIC_WEBAPP_URL(), 'x-team-id': String(team.id) },
      data: { json },
    });

    expect(response.status(), await response.text()).toBe(200);
  };

  await apiSignin({ page, email: user.email });

  // Both ways to save recipients: a new name keeps the flag and a new address clears it.
  await flagAll();
  await post('envelope.recipient.updateMany', {
    envelopeId: document.id,
    data: [
      { id: one.id, name: 'New name' },
      { id: two.id, email: 'corrected@documenso.com' },
    ],
  });
  expect(await getFailedIds()).toEqual([one.id]);

  await flagAll();
  await post('envelope.recipient.set', {
    envelopeId: document.id,
    envelopeType: 'DOCUMENT',
    recipients: [
      { id: one.id, name: 'Newer name', email: one.email, role: one.role },
      { id: two.id, name: two.name, email: 'corrected-again@documenso.com', role: two.role },
    ],
  });
  expect(await getFailedIds()).toEqual([one.id]);

  // Someone who opened the document before can still be flagged, until they open it again.
  await prisma.recipient.update({ where: { id: one.id }, data: { readStatus: ReadStatus.OPENED } });
  await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}/t/${team.url}/documents/${document.id}`);
  await expect(page.getByText('Email not delivered').first()).toBeVisible();

  await page.goto(`${NEXT_PUBLIC_WEBAPP_URL()}/sign/${one.token}`);
  await expect.poll(getFailedIds).toEqual([]);
});
