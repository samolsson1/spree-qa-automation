import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { unikEpost } from '../../support/testdata';

// "Arrange via API, act via UI": kunden skapas via API:t, som är snabbt och stabilt.
// Det som testas, inloggningen, görs i webbläsaren som en riktig kund.
async function skapaKund(request: APIRequestContext) {
  const epost = unikEpost();
  const lösenord = 'Testlösenord123!';
  // Full adress: projektets baseURL är butiken (3001), men kunden skapas i Spree (4000).
  const svar = await request.post('http://localhost:4000/api/v3/store/customers', {
    headers: { 'x-spree-api-key': process.env.STOREFRONT_PUBLISHABLE_KEY ?? '' },
    data: { email: epost, password: lösenord, password_confirmation: lösenord, first_name: 'Test', last_name: 'Kund' },
  });
  expect(svar.status(), 'kunden ska skapas via API:t').toBe(201);
  return { epost, lösenord };
}

async function loggaIn(page: Page, epost: string, lösenord: string) {
  await page.goto('/us/en/account');
  await page.getByRole('textbox', { name: 'Email' }).fill(epost);
  await page.getByRole('textbox', { name: 'Password' }).fill(lösenord);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

test.describe('Butiken: kundinloggning', () => {
  test('BUT-05 en registrerad kund kan logga in', async ({ page, request }) => {
    const kund = await test.step('Förbered: skapa kunden via API:t', () => skapaKund(request));

    await test.step('Logga in i butiken', () => loggaIn(page, kund.epost, kund.lösenord));

    // Rubriken bevisar att man är inloggad, e-posten att det är RÄTT kund.
    await expect(page.getByRole('heading', { name: 'Account Overview' }), 'kontosidan').toBeVisible();
    await expect(page.getByText(kund.epost), 'kundens egen e-post på kontosidan').toBeVisible();
  });

  test('BUT-11 fel lösenord vid kundinloggning nekas', async ({ page, request }) => {
    // Kunden finns på riktigt, så det är just lösenordet som nekas.
    const kund = await test.step('Förbered: skapa kunden via API:t', () => skapaKund(request));

    await test.step('Logga in med fel lösenord', () => loggaIn(page, kund.epost, kund.lösenord + 'FEL'));

    const fel = page.getByRole('alert').filter({ hasText: 'Invalid email or password' });
    await expect(fel, 'felmeddelandet').toBeVisible();
    await expect(page.getByRole('heading', { name: 'Account Overview' }), 'kontosidan ska inte visas').toBeHidden();
  });
});
