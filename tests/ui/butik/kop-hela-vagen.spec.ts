import { test, expect } from '@playwright/test';
import { köpSomGäst, unikEpost } from './kassa';

// Inspelad med codegen och sedan TRIMMAD. Köpstegen (dina lokatorer) ligger nu i kassa.ts,
// eftersom BUT-07 behöver samma köp. Kontrollerna av bekräftelsesidan är kvar här.

test('BUT-02 kunden kan köpa en vara hela vägen som gäst', async ({ page }) => {
  await test.step('Köp en vattenkokare som gäst', () => köpSomGäst(page, unikEpost()));

  // Dina kontroller på bekräftelsesidan.
  // "Order #R1006" blev ett mönster (varje köp får ett nytt nummer), och "main" lades till som yttersta nivå:
  // snapshoten av getByRole('main') börjar med main själv. Det som inte står med (orderraderna) kontrolleras inte här.
  // OBS: snapshoten är YAML, där " #" startar en kommentar. Därför skrivs # som \# i mönstret.
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - main:
      - heading "Thanks for your order, test!" [level=1]
      - paragraph: /Order \\#R\\d+/
      - paragraph: You will receive an email confirmation shortly.
    `);
  await expect(page.getByRole('main')).toContainText('$49.99'); // totalen: 44,99 för vattenkokaren + 5,00 i frakt
});
