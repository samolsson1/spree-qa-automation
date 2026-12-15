import { test, expect } from '@playwright/test';
import { Inloggningssida } from './inloggningssida';

const epost = process.env.ADMIN_EMAIL!;
const felLösenord = 'fel-lösenord-med-flit';

test.describe('Admin: inloggning', () => {
  test('UI-01 admin kan logga in', async ({ page }) => {
    await new Inloggningssida(page).loggaIn(epost, process.env.ADMIN_PASSWORD!);

    // Menyn finns bara för den som är inloggad.
    await expect(page.getByRole('link', { name: 'Products' }), 'adminmenyn efter inloggning').toBeVisible();
  });

  test('UI-02 fel lösenord nekas', async ({ page }) => {
    const inloggning = new Inloggningssida(page);
    await inloggning.loggaIn(epost, felLösenord);

    await expect(inloggning.felmeddelande, 'felmeddelandet').toBeVisible();
    await expect(inloggning.loggaInKnapp, 'inloggningen ska visas fortfarande').toBeVisible();
  });

  test('UI-03 formuläret är kvar och ifyllt efter en misslyckad inloggning', async ({ page }) => {
    const inloggning = new Inloggningssida(page);
    await inloggning.loggaIn(epost, felLösenord);

    await expect(inloggning.formulär, 'formulärets struktur').toMatchAriaSnapshot(`
      - paragraph: Invalid email or password
      - text: Email
      - textbox "Email"
      - text: Password
      - textbox "Password"
      - button "Sign in"
      - link "Forgot password?":
        - /url: /dashboard/forgot-password
      `);
    // Användaren ska slippa skriva om sin e-post.
    await expect(inloggning.epost, 'e-posten ska stå kvar').toHaveValue(epost);
  });
});
