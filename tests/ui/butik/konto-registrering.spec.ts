import { test, expect } from '@playwright/test';
import { unikEpost } from '../../support/testdata';
import { Registreringssida } from './registreringssida';

const lösenord = 'Testlösenord123!';

test.describe('Butiken: registrering', () => {
  test('BUT-03 en ny kund kan registrera ett konto', async ({ page }) => {
    const epost = unikEpost();
    await new Registreringssida(page).registrera({ epost, lösenord });

    await expect(page.getByRole('heading', { name: 'Account Overview' }), 'kontosidan').toBeVisible();
    await expect(page.getByText(epost), 'kundens egen e-post på kontosidan').toBeVisible();
  });

  test('BUT-04 registrering nekas när lösenorden inte stämmer', async ({ page }) => {
    await new Registreringssida(page).registrera({ epost: unikEpost(), lösenord, bekräftaLösenord: 'NågotAnnat123!' });

    await expect(page.getByText('Passwords do not match'), 'felmeddelandet').toBeVisible();
    await expect(page, 'kunden ska vara kvar på registreringen').toHaveURL(/\/account\/register/);
  });

  // Känd bugg #1: e-post utan toppdomän godtas. test.fail räknar testet som godkänt så länge buggen finns.
  // När buggen rättas blir testet rött ("Expected to fail, but passed"), och då tas test.fail bort. Se även API-15.
  test(
    'BUT-14 registrering i butiken nekas för en e-post utan toppdomän',
    { annotation: { type: 'issue', description: 'https://github.com/samolsson1/spree-qa-automation/issues/1' } },
    async ({ page }) => {
      test.fail(true, 'Känd bugg #1: e-post utan toppdomän godtas');
      await new Registreringssida(page).registrera({ epost: unikEpost('example'), lösenord });

      // Felets exakta text är okänd tills buggen är rättad, därför räcker det att det handlar om e-posten.
      await expect(page.getByRole('alert').filter({ hasText: /email/i }), 'ett fel om e-posten').toBeVisible();
      await expect(page, 'kunden ska vara kvar på registreringen').toHaveURL(/\/account\/register/);
    },
  );
});
