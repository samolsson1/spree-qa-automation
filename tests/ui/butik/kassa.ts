import { expect, type Page } from '@playwright/test';

// Gästköpet från din inspelning av BUT-02, utbrutet hit när BUT-07 behövde exakt samma steg.
// Regeln: bryt ut först när koden faktiskt upprepas, inte i förväg. Kontrollerna av RESULTATET ligger kvar i testerna.

// Köper en vattenkokare som gäst med den e-post som skickas in, och returnerar ordernumret från bekräftelsesidan.
export async function köpSomGäst(page: Page, epost: string): Promise<string> {
  // Börjar direkt på produktsidan: sökningen testas redan i BUT-01. Ett test ska testa en sak.
  await page.goto('/us/en/products/electric-kettle-1-7l');
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();

  // Kontaktuppgifter och leveransadress: varje fält fylls i en gång.
  await page.getByRole('textbox', { name: 'Email address' }).fill(epost);
  await page.getByRole('textbox', { name: 'First name' }).fill('test');
  await page.getByRole('textbox', { name: 'Last name' }).fill('kund');
  await page.getByRole('textbox', { name: 'Address', exact: true }).fill('testgata 123');
  await page.getByRole('textbox', { name: 'City' }).fill('miami');
  await page.getByLabel('State / Province').selectOption('FL');
  await page.getByRole('textbox', { name: 'ZIP / Postal code' }).fill('33101');
  // Butiken sparar adressen först när fokus LÄMNAR HELA adressrutan (AddressSection.tsx, handleContainerBlur).
  // Ett Tab från postnumret räcker inte: det hamnar i Phone, som ligger i samma ruta. Därför ett klick på rubriken
  // Shipping Method, som ligger utanför adressrutan.
  await page.getByRole('heading', { name: 'Shipping Method' }).click();

  // Väntepunkt: fraktsätten räknas fram i bakgrunden. Kontrollen VÄNTAR tills Standard syns,
  // så att Place Order inte klickas innan frakten finns.
  await expect(page.getByText('Standard$')).toBeVisible();

  await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
  await page.getByRole('button', { name: 'Place Order' }).click();

  // Ordernumret läses från bekräftelsesidan, till exempel "Order #R1006" ger "R1006".
  const rad = page.getByRole('main').getByText(/Order #R\d+/);
  await expect(rad).toBeVisible();
  return (await rad.innerText()).match(/R\d+/)![0];
}

// Unik e-post per test, så att varje test hittar SITT mejl i Mailpit och tester kan köras samtidigt.
export function unikEpost() {
  return `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}
