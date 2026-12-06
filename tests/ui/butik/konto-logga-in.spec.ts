import { test, expect } from '@playwright/test';

// Inspelad med codegen och TRIMMAD. Ändringar märkta ÄNDRAT.
// Mönstret "arrange via API, act via UI": kunden skapas via API:t (snabbt och stabilt),
// och det vi testar, inloggningen, görs i webbläsaren som en riktig kund.

// ÄNDRAT: namn som säger vad testet bevisar.
test('BUT-05 en registrerad kund kan logga in', async ({ page, request }) => {
  // ÄNDRAT: inspelningen använde ett fast konto som jag skapat för hand. Nu skapar testet en egen, unik kund,
  // så testet fungerar på en helt ny miljö (som i CI) och krockar inte med andra tester.
  const epost = `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const lösenord = 'Testlösenord123!';

  await test.step('Förbered: skapa kunden via API:t', async () => {
    // Full adress: butiksprojektets baseURL är butiken (3001), men kunden skapas i Spree (4000).
    const svar = await request.post('http://localhost:4000/api/v3/store/customers', {
      headers: { 'x-spree-api-key': process.env.STOREFRONT_PUBLISHABLE_KEY ?? '' },
      data: {
        email: epost,
        password: lösenord,
        password_confirmation: lösenord,
        first_name: 'Test',
        last_name: 'Kund',
      },
    });
    expect(svar.status(), 'kunden skapades inte').toBe(201);
  });

  await test.step('Logga in i butiken', async () => {
    await page.goto('/us/en/account'); // ÄNDRAT: adressen kommer från baseURL
    // ÄNDRAT: bort med klick, Tab och det första felstavade lösenordet. Kvar: bara det en kund måste göra.
    await page.getByRole('textbox', { name: 'Email' }).fill(epost);
    await page.getByRole('textbox', { name: 'Password' }).fill(lösenord);
    await page.getByRole('button', { name: 'Sign In' }).click();
  });

  // Din kontroll från inspelningen, plus kundens e-post: rubriken bevisar att man är inloggad,
  // e-posten att det är RÄTT kund som är inloggad.
  await expect(page.getByRole('heading', { name: 'Account Overview' })).toBeVisible();
  await expect(page.getByText(epost)).toBeVisible();
});
