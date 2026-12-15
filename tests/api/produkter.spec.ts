import { test, expect } from '@playwright/test';

// Butikens API (Store API) för produkter. Svaren är JSON, listor har "data" och "meta",
// nyckeln skickas i headern x-spree-api-key (läggs på automatiskt av projektet "api" i konfigen).
const BAS = '/api/v3/store';

test.describe('Store API: produkter', () => {
  test('API-02 produktlistan svarar med produkter i USD och sidinformation', async ({ request }) => {
    const svar = await request.get(`${BAS}/products`);
    expect(svar.status(), 'produktlistans status').toBe(200);

    const kropp = await svar.json();
    // Sidinformationen ska hänga ihop: totalen finns, och den här sidan har produkter.
    expect(kropp.meta.count, 'totalt antal produkter').toBeGreaterThan(0);
    expect(kropp.data.length, 'antal produkter på sidan').toBeGreaterThan(0);
    // Varje produkt på sidan ska ha ett namn och ett pris i butikens valuta.
    for (const produkt of kropp.data) {
      expect(produkt.name, `namnet på ${produkt.slug}`).toBeTruthy();
      expect(produkt.price.currency, `valutan för ${produkt.slug}`).toBe('USD');
    }
  });

  test('API-03 en känd produkt har rätt namn, pris och lagerstatus', async ({ request }) => {
    const svar = await request.get(`${BAS}/products/electric-kettle-1-7l`);
    expect(svar.status(), 'produktens status').toBe(200);

    const produkt = await svar.json();
    expect(produkt.name, 'namnet').toBe('Electric Kettle 1.7L');
    expect(produkt.price.amount, 'priset').toBe('44.99'); // samma pris som UI-testerna kontrollerar i kundvagnen
    expect(produkt.price.currency, 'valutan').toBe('USD');
    expect(produkt.in_stock, 'lagerstatusen').toBe(true);
  });

  test('API-04 en produkt som inte finns ger 404', async ({ request }) => {
    const svar = await request.get(`${BAS}/products/finns-inte-${Date.now()}`);
    expect(svar.status(), 'en okänd produkt ska ge 404').toBe(404);
  });

  test.describe('utan giltig nyckel', () => {
    // test.use ändrar inställningen bara för testerna i det här blocket.
    test.describe('ingen nyckel', () => {
      test.use({ extraHTTPHeaders: {} });

      test('API-05 utan nyckel nekas med 401', async ({ request }) => {
        const svar = await request.get(`${BAS}/products`);
        expect(svar.status(), 'anropet ska nekas').toBe(401);
      });
    });

    test.describe('fel nyckel', () => {
      test.use({ extraHTTPHeaders: { 'x-spree-api-key': 'pk_fel_nyckel_med_flit' } });

      test('API-06 en påhittad nyckel nekas med 401', async ({ request }) => {
        const svar = await request.get(`${BAS}/products`);
        expect(svar.status(), 'anropet ska nekas').toBe(401);
      });
    });
  });
});
