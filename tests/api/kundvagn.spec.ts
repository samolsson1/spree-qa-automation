import { test, expect, type APIRequestContext } from '@playwright/test';

// Butikens API för kundvagnen (gästkund):
//  - POST /carts skapar en kundvagn med ett id och en egen token.
//  - Kundvagnens token skickas i headern x-spree-token. Utan den, eller med en ANNAN kundvagns token, svarar API:et 403.
// Testdata: varje test skapar sina egna kundvagnar, så testerna är oberoende av varandra och kan köras samtidigt.
// Tomma gästkundvagnar städas bort av Spree själv (bakgrundsjobbet reap_expired_carts).
const BAS = '/api/v3/store';

// Skapar en ny, tom kundvagn och returnerar dess id och token.
async function nyKundvagn(request: APIRequestContext) {
  const svar = await request.post(`${BAS}/carts`, { data: {} });
  expect(svar.status(), 'kundvagnen ska skapas').toBe(201);
  const { id, token } = await svar.json();
  return { id: id as string, token: token as string };
}

// Hämtar produktens standardvariant (id:t läses från API:et i stället för att skrivas in i testet).
async function variantFör(request: APIRequestContext, slug: string) {
  const svar = await request.get(`${BAS}/products/${slug}`);
  expect(svar.status(), 'produkten ska finnas').toBe(200);
  return (await svar.json()).default_variant_id as string;
}

test.describe('Store API: kundvagn', () => {
  test('API-07 en ny kundvagn är tom och i USD', async ({ request }) => {
    const svar = await request.post(`${BAS}/carts`, { data: {} });
    expect(svar.status(), 'kundvagnen ska skapas').toBe(201);

    const kundvagn = await svar.json();
    expect(kundvagn.id, 'kundvagnens id').toMatch(/^cart_/);
    expect(kundvagn.token, 'kundvagnen ska ha en egen token').toBeTruthy();
    expect(kundvagn.total, 'totalen i en tom kundvagn').toBe('0.00');
    expect(kundvagn.currency, 'valutan').toBe('USD');
  });

  test('API-08 två vattenkokare ger rätt total (2 × 44,99 = 89,98)', async ({ request }) => {
    const { id, token } = await nyKundvagn(request);
    const variant = await variantFör(request, 'electric-kettle-1-7l');

    const svar = await request.post(`${BAS}/carts/${id}/items`, {
      headers: { 'x-spree-token': token }, // kundvagnens egen nyckel
      data: { variant_id: variant, quantity: 2 },
    });
    expect(svar.status(), 'varan ska läggas till').toBe(201);

    const kundvagn = await svar.json();
    expect(kundvagn.items, 'samma vara ska bli en rad').toHaveLength(1);
    expect(kundvagn.items[0].quantity, 'antalet på raden').toBe(2);
    expect(kundvagn.item_total, 'varornas summa').toBe('89.98');
    expect(kundvagn.total, 'totalen, utan frakt som räknas i kassan').toBe('89.98');
  });

  test('API-09 en kundvagn kan inte läsas utan sin token', async ({ request }) => {
    const { id } = await nyKundvagn(request);

    const svar = await request.get(`${BAS}/carts/${id}`); // utan x-spree-token
    expect(svar.status(), 'läsning utan token ska nekas').toBe(403);
  });

  test('API-10 en annan kunds token kan varken läsa eller ändra kundvagnen', async ({ request }) => {
    const kundA = await nyKundvagn(request);
    const kundB = await nyKundvagn(request);
    const variant = await variantFör(request, 'electric-kettle-1-7l');

    await test.step('Positiv kontroll: A läser sin egen kundvagn', async () => {
      // Bevisar att ett 403 nedan beror på FEL ÄGARE, inte på att anropet i sig är fel.
      const svar = await request.get(`${BAS}/carts/${kundA.id}`, { headers: { 'x-spree-token': kundA.token } });
      expect(svar.status(), 'A ska få läsa sin egen kundvagn').toBe(200);
    });

    await test.step('B försöker läsa A:s kundvagn', async () => {
      const svar = await request.get(`${BAS}/carts/${kundA.id}`, { headers: { 'x-spree-token': kundB.token } });
      expect(svar.status(), 'B ska inte få läsa').toBe(403);
    });

    await test.step('B försöker lägga en vara i A:s kundvagn', async () => {
      const svar = await request.post(`${BAS}/carts/${kundA.id}/items`, {
        headers: { 'x-spree-token': kundB.token },
        data: { variant_id: variant, quantity: 1 },
      });
      expect(svar.status(), 'B ska inte få ändra').toBe(403);
    });
  });
});
