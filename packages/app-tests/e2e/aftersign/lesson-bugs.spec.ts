import fs from 'node:fs';
import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { createDocumentAuthOptions } from '@documenso/lib/utils/document-auth';
import { prisma } from '@documenso/prisma';
import {
  seedBlankDocument,
  seedPendingDocument,
  seedPendingDocumentWithFullFields,
} from '@documenso/prisma/seed/documents';
import { seedDirectTemplate } from '@documenso/prisma/seed/templates';
import { seedUser } from '@documenso/prisma/seed/users';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { FieldType } from '@prisma/client';
import { base32 } from '@scure/base';
import { generateHOTP } from 'oslo/otp';

import { apiSignin } from '../fixtures/authentication';
import {
  clickAddMyselfButton,
  clickEnvelopeEditorStep,
  getEnvelopeEditorSettingsTrigger,
  getRecipientEmailInputs,
  openDocumentEnvelopeEditor,
} from '../fixtures/envelope-editor';
import { signSignaturePad } from '../fixtures/signature';

/**
 * Bugs that the Aftersign how-to lessons ran into (QA Incidents 128 to 131).
 */

const useBulgarian = async (context: BrowserContext) => {
  // The value that the app itself writes: base64 of the JSON string "bg".
  const value = encodeURIComponent(Buffer.from(JSON.stringify('bg')).toString('base64'));

  await context.addCookies([{ name: 'lang', value, url: NEXT_PUBLIC_WEBAPP_URL() }]);
};

const saveEmailSettings = async (page: Page, { subject, message }: { subject: string; message: string }) => {
  await getEnvelopeEditorSettingsTrigger(page).click();
  await page.getByRole('button', { name: 'Notifications' }).click();
  await page.locator('input[name="meta.subject"]').fill(subject);
  await page.locator('textarea[name="meta.message"]').fill(message);
  await page.getByRole('button', { name: 'Update' }).click();
  await expect(page.getByRole('heading', { name: 'Document Settings' })).not.toBeVisible();
};

const openSendDialog = async (page: Page) => {
  await page.locator('button[title="Send Envelope"]').click();
  await expect(page.getByRole('heading', { name: 'Send Document' })).toBeVisible();
};

/** Types the current code of the authenticator that the dialog asks to set up. */
const enterAuthenticatorCode = async (page: Page) => {
  const dialog = page.getByRole('dialog').filter({ hasText: 'Enable Authenticator App' });
  const secret = await dialog.locator('p.font-mono').innerText();
  const code = await generateHOTP(base32.decode(secret.trim()), Math.floor(Date.now() / 30_000));

  await dialog.locator('input').first().fill(code);
  await dialog.getByRole('button', { name: 'Enable 2FA' }).click();
};

const BACKUP_CODE = /[0-9A-F]{5}-[0-9A-F]{5}/;

test('[AFTERSIGN]: the subject and message from the settings are sent with the document', async ({ page }) => {
  const { envelopeId, userEmail } = await openDocumentEnvelopeEditor(page);

  await clickAddMyselfButton(page);
  await expect(getRecipientEmailInputs(page).first()).toHaveValue(userEmail);
  await clickEnvelopeEditorStep(page, 'addFields');

  const canvas = page.locator('.konva-container canvas').first();

  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: 'Signature', exact: true }).click();
  await canvas.click({ position: { x: 120, y: 140 } });
  await expect(page.getByText('1 Field')).toBeVisible();
  await clickEnvelopeEditorStep(page, 'upload');

  const subject = page.locator('input[name="meta.subject"]');
  const message = page.locator('textarea[name="meta.message"]');

  await saveEmailSettings(page, { subject: 'First subject', message: 'First message' });
  await openSendDialog(page);
  await expect(subject).toHaveValue('First subject');
  await expect(message).toHaveValue('First message');

  // Text typed in the send window survives closing it.
  await message.fill('Typed in the send window');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await openSendDialog(page);
  await expect(message).toHaveValue('Typed in the send window');
  await page.getByRole('button', { name: 'Cancel' }).click();

  // Settings saved after that win.
  await saveEmailSettings(page, { subject: 'Final subject', message: 'Final message' });
  await openSendDialog(page);
  await expect(subject).toHaveValue('Final subject');
  await expect(message).toHaveValue('Final message');

  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('Envelope distributed').first()).toBeVisible();

  const { documentMeta } = await prisma.envelope.findUniqueOrThrow({
    where: {
      id: envelopeId,
    },
    include: {
      documentMeta: true,
    },
  });

  expect(documentMeta).toMatchObject({ subject: 'Final subject', message: 'Final message' });
});

test('[AFTERSIGN]: turning on two-factor shows the backup codes until they are closed', async ({ page }) => {
  const { user } = await seedUser();

  await apiSignin({ page, email: user.email, redirectPath: '/settings/security' });
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enable 2FA' }).click();
  await enterAuthenticatorCode(page);

  const dialog = page.getByRole('dialog').filter({ hasText: 'Backup codes' });

  await expect(dialog.getByText(BACKUP_CODE)).toHaveCount(10);

  // Going to a password manager and back refreshes the session.
  const refreshed = page.waitForResponse(/organisation\.internal\.getOrganisationSession/);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await refreshed;
  await page.waitForTimeout(500);
  await expect(dialog.getByText(BACKUP_CODE)).toHaveCount(10);

  const downloading = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download' }).click();
  const download = await downloading;

  expect(download.suggestedFilename()).toBe('aftersign-2FA-recovery-codes.txt');
  expect(fs.readFileSync(await download.path(), 'utf-8').split('\n')).toHaveLength(10);

  await dialog.getByRole('button', { name: 'Close' }).first().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Disable 2FA' })).toBeVisible();
});

test('[AFTERSIGN]: turning on two-factor while signing shows the backup codes first', async ({ page }) => {
  const { user, team } = await seedUser();
  const { user: signer } = await seedUser();

  const { recipients } = await seedPendingDocumentWithFullFields({
    owner: user,
    teamId: team.id,
    recipients: [signer],
    fields: [FieldType.SIGNATURE],
    updateDocumentOptions: {
      authOptions: createDocumentAuthOptions({
        globalAccessAuth: [],
        globalActionAuth: ['TWO_FACTOR_AUTH'],
      }),
    },
  });

  const [{ token, fields }] = recipients;

  await apiSignin({ page, email: signer.email, redirectPath: `/sign/${token}` });
  await signSignaturePad(page);
  await page.locator(`#field-${fields[0].id}`).getByRole('button').click();
  await page.getByRole('button', { name: 'Enable 2FA' }).click();
  await enterAuthenticatorCode(page);

  const dialog = page.getByRole('dialog').filter({ hasText: 'Backup codes' });

  await expect(dialog.getByText(BACKUP_CODE)).toHaveCount(10);
  await dialog.getByRole('button', { name: 'Close' }).first().click();

  // The signing window goes on to ask for a code.
  await expect(page.getByText('2FA token')).toBeVisible();
});

test('[AFTERSIGN]: a team with a Bulgarian name can be created with the suggested address', async ({ page }) => {
  const { user, organisation } = await seedUser({ isPersonalOrganisation: false });

  // Unique, so that the test can run again on the same database.
  const suffix = Date.now().toString();

  await apiSignin({ page, email: user.email, redirectPath: `/o/${organisation.url}/settings/teams` });
  await page.getByRole('button', { name: 'Create team' }).click();
  await page.getByLabel('Team Name').pressSequentially(`Счетоводство ${suffix}`);
  await expect(page.getByLabel('Team URL')).toHaveValue(`schetovodstvo-${suffix}`);
  await page.getByTestId('dialog-create-team-button').click();
  await expect(page.getByText('Your team has been created.').first()).toBeVisible();
});

test('[AFTERSIGN]: the Bulgarian wording that the lessons reported', async ({ page, context }) => {
  await useBulgarian(context);

  const { user, team } = await seedUser();
  const document = await seedPendingDocument(user, team.id, ['signer@documenso.com'], {
    createDocumentOptions: { title: 'Договор' },
  });

  await prisma.documentMeta.update({
    where: {
      id: document.documentMetaId,
    },
    data: {
      language: 'bg',
    },
  });

  await apiSignin({ page, email: user.email, redirectPath: `/t/${team.url}/documents` });

  await page.locator('tr', { hasText: 'Договор' }).getByRole('checkbox').click();
  await expect(page.getByRole('button', { name: 'Отмени', exact: true })).toBeVisible();

  await page.goto(`/t/${team.url}/documents/${document.id}`);
  await page.waitForLoadState('networkidle');
  await page.getByTestId('document-page-view-action-btn').click();
  await page.getByRole('menuitem', { name: 'Дневник на действията' }).click();
  await expect(page.getByText('[Подписващ]')).toBeVisible();
  await expect(page.getByText('[SIGNER]')).toHaveCount(0);

  await seedDirectTemplate({ title: 'Шаблон', userId: user.id, teamId: team.id });
  await page.goto(`/t/${team.url}/settings/public-profile`);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Свържи шаблон' }).click();
  await expect(
    page.getByRole('heading', { name: `Шаблони за директно подписване на екип „${team.name}“` }),
  ).toBeVisible();
});

test('[AFTERSIGN]: a copy is named in the language of the document', async ({ page }) => {
  const { user, team } = await seedUser();

  await apiSignin({ page, email: user.email });

  for (const { language, title } of [
    { language: 'bg', title: 'Договор (копие)' },
    { language: 'en', title: 'Договор (copy)' },
  ]) {
    const document = await seedBlankDocument(user, team.id, {
      createDocumentOptions: { title: 'Договор' },
    });

    await prisma.documentMeta.update({
      where: {
        id: document.documentMetaId,
      },
      data: {
        language,
      },
    });

    const response = await page.request.post(`${NEXT_PUBLIC_WEBAPP_URL()}/api/trpc/envelope.saveAsTemplate`, {
      headers: { origin: NEXT_PUBLIC_WEBAPP_URL(), 'x-team-id': String(team.id) },
      data: { json: { envelopeId: document.id, includeRecipients: true, includeFields: true } },
    });

    expect(response.status(), await response.text()).toBe(200);

    const copy = await prisma.envelope.findFirst({
      where: {
        teamId: team.id,
        title,
      },
    });

    expect(copy, title).not.toBeNull();
  }
});
