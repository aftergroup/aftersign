import { expect, type Page, test } from '@playwright/test';

import { waitForHydration } from '../fixtures/hydration';

test.use({ storageState: { cookies: [], origins: [] } });

// The app's lang cookie is a react-router cookie: base64 of the JSON value.
const setLang = async (page: Page, lang: 'bg' | 'en') => {
  const baseURL = test.info().project.use.baseURL ?? 'http://localhost:3000';
  const value = encodeURIComponent(Buffer.from(JSON.stringify(lang)).toString('base64'));

  await page.context().addCookies([{ name: 'lang', value, url: baseURL }]);
};

test('[AFTERSIGN] landing request-access form says it is for Aftergroup clients and sends', async ({ page }) => {
  await setLang(page, 'bg');
  await page.goto('/');
  await page.locator('html[data-al-hydrated]').waitFor({ state: 'attached' });

  await page.locator('#signin').getByRole('button', { name: 'Заявете достъп' }).click();

  const dialog = page.getByTestId('request-access-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('само за клиенти на Aftergroup');

  // Empty submit shows field errors and sends nothing.
  await dialog.getByRole('button', { name: 'Изпратете заявката' }).click();
  await expect(dialog.getByText('Попълнете това поле.').first()).toBeVisible();

  await dialog.getByLabel('Име и фамилия').fill('Мария Петрова');
  await dialog.getByLabel('Фирма').fill('Студио Ведра');
  await dialog.getByLabel('Имейл').fill(`maria+${Date.now()}@example.com`);

  const response = page.waitForResponse((r) => r.url().includes('/api/request-access'));
  await dialog.getByRole('button', { name: 'Изпратете заявката' }).click();

  expect((await response).status()).toBe(200);
  await expect(dialog.getByText('Получихме заявката ви')).toBeVisible();
});

test('[AFTERSIGN] a refused sign-in opens the request-access form', async ({ page }) => {
  await setLang(page, 'bg');
  await page.goto('/signin?error=SIGNIN_NOT_ALLOWED');

  const dialog = page.getByTestId('request-access-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Този имейл още няма достъп до Aftersign');
  await expect(dialog).toContainText('само за клиенти на Aftergroup');
});

test('[AFTERSIGN] sign-in page offers request access instead of sign up', async ({ page }) => {
  await setLang(page, 'bg');
  await page.goto('/signin');
  await waitForHydration(page, 'input[name="email"]');

  await expect(page.getByTestId('request-access-dialog')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Регистрация|Sign up/ })).toHaveCount(0);

  await page.getByRole('button', { name: 'Заявете достъп' }).click();
  await expect(page.getByTestId('request-access-dialog')).toContainText('само за клиенти на Aftergroup');
});

test('[AFTERSIGN] request-access API rejects bad input and quietly drops bots', async ({ request }) => {
  const invalid = await request.post('/api/request-access', {
    multipart: { name: 'x', company: '', email: 'not-an-email', source: 'landing', lang: 'bg' },
  });
  expect(invalid.status()).toBe(400);

  const bot = await request.post('/api/request-access', {
    multipart: {
      name: 'Bot',
      company: 'Bot Ltd',
      email: 'bot@example.com',
      website: 'https://spam.example',
      source: 'landing',
      lang: 'bg',
    },
  });
  expect(bot.status()).toBe(200);
  expect(await bot.json()).toEqual({ ok: true });
});
