import { test, expect } from '@playwright/test';

// API-01: det enklaste möjliga testet. Svarar Spree överhuvudtaget?
// `request` är Playwrights API-klient: den skickar HTTP-anrop direkt, utan webbläsare (snabbt).
test('API-01 Spree svarar på hälsokontrollen', async ({ request }) => {
  const svar = await request.get('/up'); // baseURL + /up = http://localhost:4000/up

  expect(svar.status()).toBe(200); // kontrollen: utan den testar testet ingenting
});
