import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { seedTeamMember } from '@documenso/prisma/seed/teams';
import { seedUser } from '@documenso/prisma/seed/users';
import { expect, test } from '@playwright/test';
import { TeamMemberRole } from '@prisma/client';

import { apiSignin } from '../fixtures/authentication';

test('[TEAMS]: a token made in the settings has the access that was picked', async ({ page, request }) => {
  const { user, team } = await seedUser();

  await apiSignin({ page, email: user.email, redirectPath: `/t/${team.url}/settings/tokens` });

  await page.getByRole('button', { name: 'Create token' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Webhook manager');
  await page.getByTestId('token-scope').click();

  // The owner of an organisation who is not an instance admin.
  await expect(page.getByRole('option')).toHaveText([
    'Documents and templates',
    'Everything in this team',
    'Everything in the organisation',
  ]);
  await page.getByRole('option', { name: 'Everything in this team' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create token' }).click();

  const createdToken = page.locator('input[name="createdToken"]');

  await expect(createdToken).toHaveValue(/^api_/);

  const token = await createdToken.inputValue();
  const headers = { Authorization: `Bearer ${token}` };

  expect((await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/v2/webhook`, { headers })).status()).toBe(200);
  expect(
    (await request.get(`${NEXT_PUBLIC_WEBAPP_URL()}/api/v2/organisation/${team.organisationId}`, { headers })).status(),
  ).toBe(403);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('row', { name: 'Webhook manager' })).toContainText('Everything in this team');
});

test('[TEAMS]: a team admin is not offered access beyond the team', async ({ page }) => {
  const { team } = await seedUser();
  const teamAdmin = await seedTeamMember({ teamId: team.id, role: TeamMemberRole.ADMIN });

  await apiSignin({ page, email: teamAdmin.email, redirectPath: `/t/${team.url}/settings/tokens` });

  await page.getByRole('button', { name: 'Create token' }).click();
  await page.getByTestId('token-scope').click();

  await expect(page.getByRole('option')).toHaveText(['Documents and templates', 'Everything in this team']);
});
