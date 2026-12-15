import { test, expect } from '@playwright/test';

// Faller det här testet är det miljön som är nere, inte en enskild funktion.
test('API-01 Spree svarar på hälsokontrollen', async ({ request }) => {
  const svar = await request.get('/up');

  expect(svar.status(), 'hälsokontrollens status').toBe(200);
});
