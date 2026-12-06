import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

// Inspelad med codegen och TRIMMAD. Ändringar märkta ÄNDRAT.
// Mönstret "arrange via API, act via UI": kunden skapas via API:t (snabbt och stabilt),
// och det vi testar, inloggningen, görs i webbläsaren som en riktig kund.

// Hjälpare: skapa en ny, unik kund via API:t.
// ÄNDRAT: inspelningen använde ett fast konto som jag skapat för hand. En egen kund per test gör att testet
// fungerar på en helt ny miljö (som i CI) och inte krockar med andra tester.
async function skapaKund(request: APIRequestContext) {
  const epost = `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const lösenord = 'Testlösenord123!';
  // Full adress: butiksprojektets baseURL är butiken (3001), men kunden skapas i Spree (4000).
  const svar = await request.post('http://localhost:4000/api/v3/store/customers', {
    headers: { 'x-spree-api-key': process.env.STOREFRONT_PUBLISHABLE_KEY ?? '' },
    data: { email: epost, password: lösenord, password_confirmation: lösenord, first_name: 'Test', last_name: 'Kund' },
  });
  expect(svar.status(), 'kunden skapades inte').toBe(201);
  return { epost, lösenord };
}

// Hjälpare: dina inspelade steg för inloggningen.
// ÄNDRAT: bort med klick, Tab och det första felstavade lösenordet. Kvar: bara det en kund måste göra.
async function loggaIn(page: Page, epost: string, lösenord: string) {
  await page.goto('/us/en/account'); // ÄNDRAT: adressen kommer från baseURL
  await page.getByRole('textbox', { name: 'Email' }).fill(epost);
  await page.getByRole('textbox', { name: 'Password' }).fill(lösenord);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

test.describe('Butiken: kundinloggning', () => {
  test('BUT-05 en registrerad kund kan logga in', async ({ page, request }) => {
    const kund = await test.step('Förbered: skapa kunden via API:t', () => skapaKund(request));

    await test.step('Logga in i butiken', () => loggaIn(page, kund.epost, kund.lösenord));

    // Din kontroll från inspelningen, plus kundens e-post: rubriken bevisar att man är inloggad,
    // e-posten att det är RÄTT kund som är inloggad.
    await expect(page.getByRole('heading', { name: 'Account Overview' })).toBeVisible();
    await expect(page.getByText(kund.epost)).toBeVisible();
  });

  // Född ur felbeviset till BUT-05: samma steg med fel lösenord. Kunden finns, så det är just lösenordet som nekas.
  test('BUT-11 fel lösenord vid kundinloggning nekas', async ({ page, request }) => {
    const kund = await test.step('Förbered: skapa kunden via API:t', () => skapaKund(request));

    await test.step('Logga in med fel lösenord', () => loggaIn(page, kund.epost, kund.lösenord + 'FEL'));

    // Larmet som sidan visade i felbeviset (sidans "alert"), och att man INTE kom in.
    await expect(page.getByRole('alert').filter({ hasText: 'Invalid email or password' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Account Overview' })).toBeHidden();
  });
});
