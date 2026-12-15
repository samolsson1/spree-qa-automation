import { expect, type Page } from '@playwright/test';

// Steg i kassan som flera tester delar. Kontrollerna av RESULTATET ligger i testerna.

// Lägger en vattenkokare i kundvagnen och går till kassan. Börjar på produktsidan: sökningen testas i BUT-01.
export async function gåTillKassan(page: Page) {
  await page.goto('/us/en/products/electric-kettle-1-7l');
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
}

// Fyller i kontakt och leveransadress. En tom stad lämnar fältet City orört.
export async function fyllIAdress(page: Page, { epost, stad }: { epost: string; stad: string }) {
  await page.getByRole('textbox', { name: 'Email address' }).fill(epost);
  await page.getByRole('textbox', { name: 'First name' }).fill('test');
  await page.getByRole('textbox', { name: 'Last name' }).fill('kund');
  await page.getByRole('textbox', { name: 'Address', exact: true }).fill('testgata 123');
  if (stad) await page.getByRole('textbox', { name: 'City' }).fill(stad);
  await page.getByLabel('State / Province').selectOption('FL');
  await page.getByRole('textbox', { name: 'ZIP / Postal code' }).fill('33101');
  // Butiken sparar adressen först när fokus lämnar HELA adressrutan (AddressSection.tsx, handleContainerBlur).
  // Tab räcker inte, det hamnar i Phone i samma ruta. Därför ett klick på rubriken utanför.
  await page.getByRole('heading', { name: 'Shipping Method' }).click();
}

export async function läggOrder(page: Page) {
  await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
  await page.getByRole('button', { name: 'Place Order' }).click();
}

// Köper en vattenkokare som gäst och returnerar ordernumret från bekräftelsesidan, till exempel "R1006".
export async function köpSomGäst(page: Page, epost: string): Promise<string> {
  await gåTillKassan(page);
  await fyllIAdress(page, { epost, stad: 'miami' });
  // Frakten räknas fram i bakgrunden. Vänta tills den syns, annars klickas Place Order för tidigt.
  await expect(page.getByText('Standard$'), 'fraktsättet').toBeVisible();
  await läggOrder(page);

  const rad = page.getByRole('main').getByText(/Order #R\d+/);
  await expect(rad, 'ordernumret på bekräftelsesidan').toBeVisible();
  return (await rad.innerText()).match(/R\d+/)![0];
}
