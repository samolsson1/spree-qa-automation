import { test, expect } from '@playwright/test';

test('BUT-13 en utloggad besökare når inte orderhistoriken', async ({ page }) => {
  await page.goto('/us/en/account/orders');

  // Butiken kommer ihåg vart besökaren ville, så att hen hamnar rätt efter inloggningen.
  await expect(page, 'besökaren ska skickas till inloggningen').toHaveURL(
    /\/us\/en\/account\?redirect=%2Fus%2Fen%2Faccount%2Forders/,
  );
  await expect(page.getByText('Sign in to access your'), 'uppmaningen att logga in').toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign In' }), 'inloggningens knapp').toBeVisible();
});
