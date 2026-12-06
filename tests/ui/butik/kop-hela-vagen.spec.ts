import { test, expect } from '@playwright/test';

// Inspelad med codegen och sedan TRIMMAD: alla lokatorer och kontroller är dina, men onödiga steg från inspelningen
// (extra klick, Tab, Enter, dubbelklick och ett Place Order innan villkoren) är borttagna. Ändringarna är märkta ÄNDRAT.
// OBS: kör inte codegen --output till den här filen igen (den skrivs över).

// ÄNDRAT: namn som säger vad testet bevisar.
test('BUT-02 kunden kan köpa en vara hela vägen som gäst', async ({ page }) => {
  // Börjar direkt på produktsidan: sökningen testas redan i BUT-01. Ett test ska testa en sak.
  await page.goto('/us/en/products/electric-kettle-1-7l'); // ÄNDRAT: adressen kommer från baseURL
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();

  // Kontaktuppgifter och leveransadress: varje fält fylls i en gång.
  await page.getByRole('textbox', { name: 'Email address' }).fill('playwright@example.com');
  await page.getByRole('textbox', { name: 'First name' }).fill('test');
  await page.getByRole('textbox', { name: 'Last name' }).fill('kund');
  await page.getByRole('textbox', { name: 'Address', exact: true }).fill('testgata 123');
  await page.getByRole('textbox', { name: 'City' }).fill('miami');
  await page.getByLabel('State / Province').selectOption('FL');
  await page.getByRole('textbox', { name: 'ZIP / Postal code' }).fill('33101');
  // ÄNDRAT: butiken sparar adressen först när fokus LÄMNAR HELA adressrutan (AddressSection.tsx, handleContainerBlur).
  // Ett Tab från postnumret räcker inte: det hamnar i Phone, som ligger i samma ruta. Din inspelning klickade utanför
  // formuläret ("Back to storeContact"); här klickar vi på rubriken Shipping Method, som ligger utanför adressrutan.
  await page.getByRole('heading', { name: 'Shipping Method' }).click();

  // Din väntepunkt: fraktsätten räknas fram i bakgrunden. Kontrollen VÄNTAR tills Standard syns,
  // så att testet inte klickar Place Order innan frakten finns (det var därför förra versionen föll).
  await expect(page.getByText('Standard$')).toBeVisible();

  await page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
  await page.getByRole('button', { name: 'Place Order' }).click();

  // Dina kontroller på bekräftelsesidan.
  // ÄNDRAT: "Order #R1006" blev ett mönster (varje köp får ett nytt nummer), och "main" lades till som yttersta nivå:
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
