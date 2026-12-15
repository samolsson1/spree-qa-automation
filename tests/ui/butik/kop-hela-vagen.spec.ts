import { test, expect } from '@playwright/test';
import { unikEpost } from '../../support/testdata';
import { köpSomGäst } from './kassa';

test('BUT-02 kunden kan köpa en vara hela vägen som gäst', async ({ page }) => {
  await test.step('Köp en vattenkokare som gäst', () => köpSomGäst(page, unikEpost()));

  // Ordernumret är nytt för varje köp, därför ett mönster. Snapshoten är YAML, där # måste skrivas \#.
  await expect(page.getByRole('main'), 'bekräftelsesidan').toMatchAriaSnapshot(`
    - main:
      - heading "Thanks for your order, test!" [level=1]
      - paragraph: /Order \\#R\\d+/
      - paragraph: You will receive an email confirmation shortly.
    `);
  await expect(page.getByRole('main'), 'totalen: 44,99 + 5,00 i frakt').toContainText('$49.99');
});
