import { test, expect } from '@playwright/test';

// Inspelad med codegen, inklusive kontrollen (Assert text). Rader märkta ÄNDRAT är ändrade, med skälet bredvid.
// OBS: kör inte codegen --output till den här filen igen, den skrivs då över. Spela in nya tester till nya filer.

// ÄNDRAT: testet heter något som säger vad det bevisar (inspelningen hette 'test').
test('UI-02 fel lösenord nekas (inspelad)', async ({ page }) => {
  // ÄNDRAT: inspelningen gick först till /dashboard, som skickar vidare till /dashboard/login. Den raden behövs inte.
  await page.goto('/dashboard/login'); // ÄNDRAT: utan http://localhost:4000, den kommer från baseURL
  await page.getByRole('textbox', { name: 'Email' }).fill(process.env.ADMIN_EMAIL!); // ÄNDRAT: e-post från .env
  await page.getByRole('textbox', { name: 'Email' }).press('Tab');
  // Ett FEL lösenord med flit får stå i koden: det är ingen hemlighet, det är testdata.
  await page.getByRole('textbox', { name: 'Password' }).fill('fel-lösenord-med-flit');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Invalid email or password')).toBeVisible(); // din inspelade kontroll

  // DIN UPPGIFT: kopiera hit raden från ovning-kontroller.spec.ts som kontrollerar att knappen "Sign in" syns.
  // Den bevisar att vi är kvar på inloggningssidan, alltså att vi INTE kom in.
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
