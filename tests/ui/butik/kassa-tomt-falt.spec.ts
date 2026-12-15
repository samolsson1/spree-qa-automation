import { test, expect } from '@playwright/test';
import { unikEpost } from '../../support/testdata';
import { fyllIAdress, gåTillKassan, läggOrder } from './kassa';

test('BUT-08 ett tomt obligatoriskt adressfält stoppar kassan', async ({ page }) => {
  await gåTillKassan(page);
  await fyllIAdress(page, { epost: unikEpost(), stad: '' });
  await läggOrder(page);

  // Felet visas bara när ordern stoppas. Uppmaningen "Enter your shipping address" duger inte som bevis:
  // den syns en kort stund även med en komplett adress.
  await expect(page.getByText('Shipping address is required'), 'felmeddelandet').toBeVisible();
  await expect(page, 'kunden ska vara kvar i kassan').toHaveURL(/\/checkout\//);
  // Och det är City som saknas: fältet är obligatoriskt och webbläsaren räknar det som ej ifyllt.
  await expect(page.getByRole('textbox', { name: 'City' }), 'City ska saknas').toHaveJSProperty(
    'validity.valueMissing',
    true,
  );
});
