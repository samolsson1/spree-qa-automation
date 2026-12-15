import { test, expect } from '@playwright/test';

// Spree 6:s admin är en "single page app": servern svarar alltid 200 och webbläsarens kod skickar vidare.
// Testet bevisar att SIDAN skyddas. Att admin-API:t inte lämnar ut data är ett eget fall i katalogen (API-14).
test('UI-04 en utloggad besökare når inte adminsidorna', async ({ page }) => {
  await page.goto('/dashboard/orders');

  await expect(page, 'besökaren ska skickas till inloggningen').toHaveURL(/\/dashboard\/login/);
  await expect(page.getByText('Sign in to your admin account'), 'inloggningens rubrik').toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' }), 'inloggningens knapp').toBeVisible();
});
