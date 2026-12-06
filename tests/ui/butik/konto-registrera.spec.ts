import { test, expect } from '@playwright/test';

// Inspelad med codegen och TRIMMAD: dina lokatorer, men onödiga steg (Tab, klick på "Show password",
// det första försöket med olika lösenord) är borttagna. Ändringar märkta ÄNDRAT.

// ÄNDRAT: namn som säger vad testet bevisar.
test('BUT-03 en ny kund kan registrera ett konto', async ({ page }) => {
  // ÄNDRAT: en NY e-post varje körning. Med en fast adress fungerar testet en gång, sedan svarar Spree
  // "Email has already been taken" (bevisat 2026-12-06). Tid + slumptal gör den unik även när tester körs samtidigt.
  const epost = `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

  await page.goto('/us/en/account/register'); // ÄNDRAT: adressen kommer från baseURL
  await page.getByRole('textbox', { name: 'First name' }).fill('test');
  await page.getByRole('textbox', { name: 'Last name' }).fill('kund');
  await page.getByRole('textbox', { name: 'Email' }).fill(epost); // ÄNDRAT: den unika adressen
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('Testlösenord123!');
  await page.getByRole('textbox', { name: 'Confirm Password' }).fill('Testlösenord123!');
  await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
  await page.getByRole('button', { name: 'Create Account' }).click();

  // ÄNDRAT: inspelningen kontrollerade en div med text ihopskriven ("test kundexample1@example.") och .first().
  // Nu: rubriken som visar att man är inloggad på kontosidan, och kundens e-post på sidan.
  await expect(page.getByRole('heading', { name: 'Account Overview' })).toBeVisible();
  await expect(page.getByText(epost)).toBeVisible();
});
