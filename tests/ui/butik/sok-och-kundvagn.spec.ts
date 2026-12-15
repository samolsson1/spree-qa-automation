import { test, expect } from '@playwright/test';

test('BUT-01 kunden kan söka och lägga en vara i kundvagnen', async ({ page }) => {
  await page.goto('/us/en');
  await page.getByRole('button', { name: 'Open search' }).click();
  await page.getByRole('combobox', { name: 'Search…' }).fill('kettle');
  await page.getByRole('combobox', { name: 'Search…' }).press('Enter');
  // Vänta tills resultatsidan har laddats innan vi klickar på en produkt.
  await expect(page, 'sökresultatets adress').toHaveURL(/\/products\?q=kettle/);
  await page.getByRole('link', { name: 'Electric Kettle 1.7L' }).click();
  await page.getByRole('button', { name: 'Add to Cart' }).click();

  const kundvagn = page.getByRole('dialog', { name: /Cart/ });
  await expect(kundvagn.getByRole('heading', { name: 'Cart (1 item)' }), 'antalet i kundvagnen').toBeVisible();
  await expect(kundvagn.getByText('Electric Kettle 1.7L'), 'varan i kundvagnen').toBeVisible();
  await expect(kundvagn, 'priset i kundvagnen').toContainText('$44.99');
});
