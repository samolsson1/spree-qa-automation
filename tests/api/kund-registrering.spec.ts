import { test, expect } from '@playwright/test';
import { unikEpost } from '../support/testdata';

// Känd bugg #1: Spree godtar en e-postadress utan toppdomän (till exempel "kund@example"), så kontot kan aldrig få mejl.
// test.fail räknar testet som godkänt så länge buggen finns. När buggen rättas blir testet rött
// ("Expected to fail, but passed"), och då tas test.fail bort.
test(
  'API-15 registrering nekas för en e-post utan toppdomän',
  { annotation: { type: 'issue', description: 'https://github.com/samolsson1/spree-qa-automation/issues/1' } },
  async ({ request }) => {
    test.fail(true, 'Känd bugg #1: e-post utan toppdomän godtas');
    const epost = unikEpost('example'); // med flit ingen ".com"

    const svar = await request.post('/api/v3/store/customers', {
      data: { email: epost, password: 'Losen123!', password_confirmation: 'Losen123!' },
    });

    expect(svar.status(), 'kontot ska nekas (422), inte skapas (201)').toBe(422);
  },
);
