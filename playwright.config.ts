import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Läs hemligheter (ADMIN_EMAIL, ADMIN_PASSWORD) från .env, om filen finns. Node kan det själv, inget extra paket behövs.
// I CI finns ingen .env: där sätts värdena som hemliga miljövariabler i stället.
if (existsSync('.env')) process.loadEnvFile('.env');

// Butikens publika API-nyckel blir NY varje gång miljön byggs om. setup.mjs skriver den i miljöns .env,
// och vi hämtar bara just den raden därifrån (inte miljöns andra hemligheter).
const miljöEnv = './docker/.env';
if (!process.env.STOREFRONT_PUBLISHABLE_KEY && existsSync(miljöEnv)) {
  const rad = readFileSync(miljöEnv, 'utf8')
    .split(/\r?\n/)
    .find((r) => r.startsWith('STOREFRONT_PUBLISHABLE_KEY='));
  if (rad) process.env.STOREFRONT_PUBLISHABLE_KEY = rad.split('=')[1].trim();
}

// Inställningar för alla tester. Miljön startas separat (npm run env:setup bygger allt från noll, se docker/README.md).
export default defineConfig({
  testDir: './tests', // här ligger testerna
  fullyParallel: true, // tester körs samtidigt, därför måste de vara oberoende av varandra
  forbidOnly: !!process.env.CI, // i CI: stoppa om någon glömt test.only (som annars hoppar över alla andra)
  retries: process.env.CI ? 1 : 0, // lokalt inga omförsök: vi vill se fel direkt
  // Kontroller väntar upp till 10 s (standard är 5 s). Uppmätt 2026-12-06: admin-inloggningen tog ibland över 5 s
  // när sex tester körde samtidigt mot en Spree-server på en laptop. Höj inte mer än så för att dölja fel.
  expect: { timeout: 10_000 },
  reporter: [
    ['list'], // en rad per test i terminalen
    ['html', { open: 'never' }], // HTML-rapport, öppnas med: npm run report
  ],
  use: {
    trace: 'on-first-retry', // spela in allt som hände när ett test körs om (för felsökning)
  },
  // Ett projekt per del av systemet, var och en med sin egen adress (baseURL) och sin egen mapp.
  // Kör en del: npx playwright test --project=butik
  // Bara Chromium till att börja med: snabbare. Firefox och WebKit läggs till när testerna är stabila.
  projects: [
    {
      name: 'api', // Sprees API direkt, utan webbläsare
      testDir: './tests/api',
      use: {
        baseURL: 'http://localhost:4000',
        // Skickas med i varje API-anrop. Butikens API kräver nyckeln i headern x-spree-api-key.
        extraHTTPHeaders: { 'x-spree-api-key': process.env.STOREFRONT_PUBLISHABLE_KEY ?? '' },
      },
    },
    {
      name: 'admin', // Sprees admin-gränssnitt
      testDir: './tests/ui/admin',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4000' },
    },
    {
      name: 'butik', // butiken (storefront) som kunderna ser
      testDir: './tests/ui/butik',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3001' },
    },
  ],
});
