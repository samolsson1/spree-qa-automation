import { test, expect } from '@playwright/test';
import { unikEpost } from './kassa';

// Inspelad med codegen och TRIMMAD. Ändringar märkta ÄNDRAT.
// Negativt fall: kassan ska stoppa en order där ett obligatoriskt adressfält (City) är tomt.
// Butikens kod (AddressSection.tsx, isAddressComplete): adressen sparas bara när alla obligatoriska fält är ifyllda.
// Utforskat 2026-12-06: klickar man Place Order ändå visar kassan felet "Shipping address is required".

// ÄNDRAT: namn som säger vad testet bevisar.
test('BUT-08 ett tomt obligatoriskt adressfält stoppar kassan', async ({ page }) => {
  await page.goto('/us/en/products/electric-kettle-1-7l'); // ÄNDRAT: adressen kommer från baseURL
  // ÄNDRAT: dubbelklicket på Add to Cart blev ett klick (dubbelklick lägger två varor i kundvagnen).
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();

  // ÄNDRAT: alla Tab och upprepade klick borta. Kvar: varje fält en gång, och City lämnas tomt med flit.
  await page.getByRole('textbox', { name: 'Email address' }).fill(unikEpost());
  await page.getByRole('textbox', { name: 'First name' }).fill('test');
  await page.getByRole('textbox', { name: 'Last name' }).fill('test');
  await page.getByRole('textbox', { name: 'Address', exact: true }).fill('test1');
  await page.getByLabel('State / Province').selectOption('FL');
  await page.getByRole('textbox', { name: 'ZIP / Postal code' }).fill('33101');
  // ÄNDRAT: dina klick på "Back to storeContact" flyttade fokus ut ur adressrutan. Samma sak som i BUT-02:
  // ett klick på rubriken Shipping Method, som ligger utanför rutan, så butiken försöker spara adressen.
  await page.getByRole('heading', { name: 'Shipping Method' }).click();

  // Din kontroll: uppmaningen att fylla i adressen, i stället för fraktsätt.
  // OBS (lärdom från felbeviset): texten syns ÄVEN med full adress, en kort stund innan adressen sparats.
  // Den beskriver läget men bevisar inte att kassan stoppar. Beviset kommer efter Place Order.
  await expect(page.getByText('Enter your shipping address')).toBeVisible();

  // ÄNDRAT (nytt): försök ändå lägga ordern.
  await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
  await page.getByRole('button', { name: 'Place Order' }).click();

  // ÄNDRAT (nytt) BEVISET: kassan säger nej med ett felmeddelande, och vi är kvar i kassan.
  // Den här texten visas bara när ordern stoppas, så kontrollen väntar på ett bevis och inte på tid.
  await expect(page.getByText('Shipping address is required')).toBeVisible();
  await expect(page).toHaveURL(/\/checkout\//);
  // Och det är City som saknas: fältet har "required" och webbläsaren räknar det som ej ifyllt.
  await expect(page.getByRole('textbox', { name: 'City' })).toHaveJSProperty('validity.valueMissing', true);
});
