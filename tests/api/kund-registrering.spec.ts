import { test, expect } from '@playwright/test';

// Känd bugg #3: Spree godtar en e-postadress utan toppdomän (till exempel "kund@example"), så kontot kan aldrig få mejl.
// test.fail betyder: vi VET att testet faller just nu, och då räknas det som grönt. När buggen rättas går testet
// igenom, Playwright rapporterar det som rött ("expected to fail"), och då tar vi bort test.fail. Så syns det direkt.
test(
  'API-15 registrering nekas för en e-post utan toppdomän',
  { annotation: { type: 'issue', description: 'https://github.com/samolsson1/Automation-playwright-docker/issues/3' } },
  async ({ request }) => {
    test.fail(true, 'Känd bugg #3: e-post utan toppdomän godtas');
    const epost = `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example`; // med flit ingen ".com"

    const svar = await request.post('/api/v3/store/customers', {
      data: { email: epost, password: 'Losen123!', password_confirmation: 'Losen123!' },
    });

    expect(svar.status(), 'kontot ska nekas (422), inte skapas (201)').toBe(422);
  },
);
