import { test, expect } from '@playwright/test';

// Inspelad med codegen och TRIMMAD. Ändringar märkta ÄNDRAT.
// Åtkomst: en besökare som inte är inloggad ska inte se kundens sidor, utan skickas till inloggningen.

// ÄNDRAT: namn som säger vad testet bevisar.
test('BUT-13 en utloggad besökare når inte orderhistoriken', async ({ page }) => {
  // ÄNDRAT: inspelningen startade på adressen man SKICKADES till. Testet ska börja där besökaren FÖRSÖKER gå.
  await page.goto('/us/en/account/orders');

  // ÄNDRAT (ny kontroll, codegen kan inte spela in adresser): butiken skickar till inloggningen och kommer ihåg
  // vart besökaren ville, så att hen hamnar rätt efter inloggning.
  await expect(page).toHaveURL(/\/us\/en\/account\?redirect=%2Fus%2Fen%2Faccount%2Forders/);
  await expect(page.getByText('Sign in to access your')).toBeVisible(); // din inspelade kontroll
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible(); // ÄNDRAT: själva inloggningen visas
});
