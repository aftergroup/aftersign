import { expect, type Page, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

// The app's lang cookie is a react-router cookie: base64 of the JSON value.
const setLang = async (page: Page, lang: 'bg' | 'en') => {
  const baseURL = test.info().project.use.baseURL ?? 'http://localhost:3000';
  const value = encodeURIComponent(Buffer.from(JSON.stringify(lang)).toString('base64'));

  await page.context().addCookies([{ name: 'lang', value, url: baseURL }]);
};

test('[AFTERSIGN] signed-out root shows the Bulgarian landing page with the sign-in form', async ({ page }) => {
  await setLang(page, 'bg');

  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Подписан договор още днес.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Влезте в Aftersign' })).toBeVisible();
  await expect(page.locator('#signin').getByLabel('Имейл')).toBeVisible();
  await expect(page.getByTestId('landing-copyright')).toContainText('Афтъргруп ЕООД');
  await expect(page.getByTestId('landing-copyright')).toContainText('Всички права запазени.');
});

test('[AFTERSIGN] landing switches to English from the flag menu', async ({ page }) => {
  await setLang(page, 'bg');
  await page.goto('/');
  await page.locator('html[data-al-hydrated]').waitFor({ state: 'attached' });

  await page.getByRole('button', { name: 'Език: Български' }).first().click();
  await page.getByRole('option', { name: 'English' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Contract signed, today.' })).toBeVisible();
  await expect(page.getByTestId('landing-copyright')).toContainText('Aftergroup Ltd.');

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Contract signed, today.' })).toBeVisible();
});

test('[AFTERSIGN] landing keeps the app screenshot flat under reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();

  await page.goto('/');
  await page.locator('html[data-al-hydrated]').waitFor({ state: 'attached' });

  const stage = page.getByTestId('landing-stage');
  await stage.scrollIntoViewIfNeeded();

  await expect(stage).toHaveCSS('transform', 'none');

  await context.close();
});
