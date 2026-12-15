import type { Page } from '@playwright/test';

// Butikens sida för att skapa ett konto.
export class Registreringssida {
  constructor(private readonly page: Page) {}

  async registrera(kund: { epost: string; lösenord: string; bekräftaLösenord?: string }) {
    await this.page.goto('/us/en/account/register');
    await this.page.getByRole('textbox', { name: 'First name' }).fill('Test');
    await this.page.getByRole('textbox', { name: 'Last name' }).fill('Kund');
    await this.page.getByRole('textbox', { name: 'Email' }).fill(kund.epost);
    await this.page.getByRole('textbox', { name: 'Password', exact: true }).fill(kund.lösenord);
    await this.page.getByRole('textbox', { name: 'Confirm Password' }).fill(kund.bekräftaLösenord ?? kund.lösenord);
    await this.page.getByRole('checkbox', { name: 'I agree to the Privacy Policy' }).click();
    await this.page.getByRole('button', { name: 'Create Account' }).click();
  }
}
