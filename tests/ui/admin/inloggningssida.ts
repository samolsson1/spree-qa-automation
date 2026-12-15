import type { Locator, Page } from '@playwright/test';

// Adminens inloggningssida. Ändras sidan i en ny version av Spree räcker det att rätta här.
export class Inloggningssida {
  readonly epost: Locator;
  readonly lösenord: Locator;
  readonly loggaInKnapp: Locator;
  readonly felmeddelande: Locator;
  readonly formulär: Locator;

  constructor(private readonly page: Page) {
    this.epost = page.getByRole('textbox', { name: 'Email' });
    this.lösenord = page.getByRole('textbox', { name: 'Password' });
    this.loggaInKnapp = page.getByRole('button', { name: 'Sign in' });
    this.felmeddelande = page.getByText('Invalid email or password');
    this.formulär = page.locator('form'); // formuläret saknar namn, så getByRole('form') hittar det inte
  }

  async loggaIn(epost: string, lösenord: string) {
    await this.page.goto('/dashboard/login');
    await this.epost.fill(epost);
    await this.lösenord.fill(lösenord);
    await this.loggaInKnapp.click();
  }
}
