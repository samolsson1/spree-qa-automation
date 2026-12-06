import { test, expect } from '@playwright/test';

// Inspelad med codegen, inklusive kontrollen (Assert text), och TRIMMAD: Tab, extra klick och ett första
// "Create Account" innan lösenordet var ändrat är borttagna. Ändringar märkta ÄNDRAT.

// ÄNDRAT: namn som säger vad testet bevisar.
test('BUT-04 registrering nekas när lösenorden inte stämmer', async ({ page }) => {
  // ÄNDRAT: unik e-post. Om Spree av en bugg ändå skapade kontot, ska nästa körning falla av RÄTT skäl
  // och inte på "Email has already been taken".
  const epost = `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

  await page.goto('/us/en/account/register'); // ÄNDRAT: adressen kommer från baseURL
  await page.getByRole('textbox', { name: 'First name' }).fill('kund');
  await page.getByRole('textbox', { name: 'Last name' }).fill('test');
  await page.getByRole('textbox', { name: 'Email' }).fill(epost); // ÄNDRAT: den unika adressen
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('testar123');
  await page.getByRole('textbox', { name: 'Confirm Password' }).fill('testthhdhd'); // olika med flit
  await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
  await page.getByRole('button', { name: 'Create Account' }).click();

  await expect(page.getByText('Passwords do not match')).toBeVisible(); // din inspelade kontroll
  // ÄNDRAT: kontroll nummer två. Vi är kvar på registreringen, alltså skapades inget konto.
  await expect(page).toHaveURL(/\/account\/register/);
});
