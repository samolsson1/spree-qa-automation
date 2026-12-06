import { test, expect } from '@playwright/test';

// Inspelad med codegen och TRIMMAD. Ändringar märkta ÄNDRAT.
// Åtkomst: en besökare som inte är inloggad ska inte se adminsidorna, utan skickas till inloggningen.
// Spree 6:s admin är en "single page app": servern svarar alltid 200 och webbläsarens kod skickar vidare.
// Det här testet bevisar alltså att SIDAN skyddas. Att admin-API:t inte lämnar ut data är ett eget fall i katalogen.

// ÄNDRAT: namn som säger vad testet bevisar.
test('UI-04 en utloggad besökare når inte adminsidorna', async ({ page }) => {
  // ÄNDRAT: inspelningen startade på adressen man SKICKADES till. Testet ska börja där besökaren FÖRSÖKER gå.
  await page.goto('/dashboard/orders');

  // ÄNDRAT (ny kontroll, codegen kan inte spela in adresser): besökaren hamnar på inloggningen.
  await expect(page).toHaveURL(/\/dashboard\/login/);
  await expect(page.getByText('Sign in to your admin account')).toBeVisible(); // din inspelade kontroll
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible(); // ÄNDRAT: själva inloggningen visas
});
