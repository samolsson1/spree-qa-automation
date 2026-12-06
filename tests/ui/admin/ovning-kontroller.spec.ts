import { test, expect } from '@playwright/test';

// Övning: de fyra kontrolltyperna, inspelade med codegen efter en misslyckad inloggning.
// Rader märkta ÄNDRAT är ändrade, med skälet bredvid. Kör inte codegen --output till den här filen igen (den skrivs över).

// ÄNDRAT: namn som säger vad testet bevisar.
test('UI-03 misslyckad inloggning: alla fyra kontrolltyper', async ({ page }) => {
  await page.goto('/dashboard/login'); // ÄNDRAT: adressen kommer från baseURL
  await page.getByRole('textbox', { name: 'Email' }).fill(process.env.ADMIN_EMAIL!); // ÄNDRAT: e-post från .env
  await page.getByRole('textbox', { name: 'Password' }).click();
  await page.getByRole('textbox', { name: 'Password' }).fill('password123!!'); // fel lösenord, som inspelat (testdata)
  await page.getByRole('button', { name: 'Sign in' }).click();

  // 1. Assert visibility: knappen finns kvar, alltså är vi kvar på inloggningssidan (vi kom inte in).
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

  // 2. Assert text: rätt felmeddelande. page.locator('form') valde codegen eftersom formuläret saknar namn.
  await expect(page.locator('form')).toContainText('Invalid email or password');

  // 3. Assert value: e-posten står kvar i fältet efter felet (användaren slipper skriva om den).
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue(process.env.ADMIN_EMAIL!); // ÄNDRAT: från .env

  // 4. Assert snapshot: hela formulärets struktur OCH fältens värden, precis som inspelat.
  // Värdena är testdata (fel lösenord). Spela aldrig in en snapshot efter att ha skrivit ett RIKTIGT lösenord.
  await expect(page.locator('form')).toMatchAriaSnapshot(`
    - paragraph: Invalid email or password
    - text: Email
    - textbox "Email":
      - /placeholder: admin@example.com
      - text: playwright@example.com
    - text: Password
    - textbox "Password": password123!!
    - button "Sign in"
    - link "Forgot password?":
      - /url: /dashboard/forgot-password
    `);
});
