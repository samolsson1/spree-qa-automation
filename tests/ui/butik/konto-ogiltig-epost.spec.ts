import { test, expect } from '@playwright/test';

// Känd bugg #3, sedd som kunden ser den: registreringen godtar en e-post utan toppdomän.
// Stegen är samma som i den inspelade BUT-04 (konto-fel-losenord.spec.ts). Om test.fail: se API-15.
test(
  'BUT-14 registrering i butiken nekas för en e-post utan toppdomän',
  { annotation: { type: 'issue', description: 'https://github.com/samolsson1/Automation-playwright-docker/issues/3' } },
  async ({ page }) => {
    test.fail(true, 'Känd bugg #3: e-post utan toppdomän godtas');
    const epost = `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example`; // med flit ingen ".com"

    await page.goto('/us/en/account/register');
    await page.getByRole('textbox', { name: 'First name' }).fill('kund');
    await page.getByRole('textbox', { name: 'Last name' }).fill('test');
    await page.getByRole('textbox', { name: 'Email' }).fill(epost);
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('Losen123!');
    await page.getByRole('textbox', { name: 'Confirm Password' }).fill('Losen123!');
    await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Förväntat: ett felmeddelande om e-posten (Rails standardtext är "Email is invalid") och inget konto.
    await expect(page.getByRole('alert').filter({ hasText: /email/i }), 'ett fel om e-posten ska visas').toBeVisible();
    await expect(page).toHaveURL(/\/account\/register/);
  },
);
