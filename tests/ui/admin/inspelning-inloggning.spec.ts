import { test, expect } from '@playwright/test';

// Inspelad med codegen. Rader märkta ÄNDRAT är ändrade, med skälet bredvid.
// OBS: kör inte codegen --output till den här filen igen, den skrivs då över. Spela in nya tester till nya filer.

// ÄNDRAT: testet heter något som säger vad det bevisar (inspelningen hette 'test').
test('UI-01 admin kan logga in (inspelad)', async ({ page }) => {
  await page.goto('/dashboard/login'); // ÄNDRAT: utan http://localhost:4000, den kommer från baseURL i konfigen
  await page.getByRole('textbox', { name: 'Email' }).fill(process.env.ADMIN_EMAIL!); // ÄNDRAT: e-post från .env
  await page.getByRole('textbox', { name: 'Email' }).press('Tab');
  await page.getByRole('textbox', { name: 'Password' }).fill(process.env.ADMIN_PASSWORD!); // ÄNDRAT: lösenordet ur koden, in i .env
  await page.getByRole('button', { name: 'Sign in' }).click();

  // ÄNDRAT: kontrollen som inspelningen saknade. Samma rad som knappen "Assert visibility" i codegen skapar.
  // Utan den blir testet grönt så länge knappen går att klicka, även om inloggningen misslyckas.
  await expect(page.getByRole('link', { name: 'Products' })).toBeVisible();
});
