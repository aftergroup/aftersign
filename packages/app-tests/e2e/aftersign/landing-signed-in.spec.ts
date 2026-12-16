import { seedUser } from '@documenso/prisma/seed/users';
import { expect, test } from '@playwright/test';

import { apiSignin } from '../fixtures/authentication';

test.use({ storageState: { cookies: [], origins: [] } });

test('[AFTERSIGN] signed-in user opening the root goes to their documents, not the landing', async ({ page }) => {
  const { user, team } = await seedUser();

  await apiSignin({ page, email: user.email, redirectPath: '/' });

  await expect(page).toHaveURL(new RegExp(`/t/${team.url}/documents`));
  await expect(page.getByRole('heading', { name: 'Влезте в Aftersign' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Sign in to Aftersign' })).toHaveCount(0);
});
