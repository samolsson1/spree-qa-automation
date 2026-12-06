import { test, expect } from '@playwright/test';

test('BUT-01 kunden kan söka och lägga en vara i kundvagnen', async ({ page }) => {
  await page.goto('/us/en');
  await page.getByRole('button', { name: 'Open search' }).click();
  await page.getByRole('combobox', { name: 'Search…' }).fill('kettle');
  await page.getByRole('combobox', { name: 'Search…' }).press('Enter');
  // Väntepunkt: sökningen har tagit oss till resultatsidan innan vi klickar på en produkt.
  await expect(page).toHaveURL(/\/products\?q=kettle/);
  await page.getByRole('link', { name: 'Electric Kettle 1.7L' }).click();
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await expect(page.getByRole('dialog', { name: /Cart/ })).toContainText('$44.99');
  await expect(page.getByRole('dialog', { name: /Cart/ })).toMatchAriaSnapshot(`
    - heading "Cart (1 item)" [level=2]
    - button "Close cart"
    `);
  await expect(page.getByRole('dialog', { name: /Cart/ }).getByText('Electric Kettle 1.7L')).toBeVisible();
});
