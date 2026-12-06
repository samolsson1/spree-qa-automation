// Lint: hittar dåliga vanor och vanliga fel. Körs med: npm run lint
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import globals from 'globals';

export default tseslint.config(
  // Butiken är tredjepartskod (se NOTICE.md), och genererade mappar ska inte lintas.
  { ignores: ['storefront/**', 'node_modules/**', 'test-results/**', 'playwright-report/**', 'blob-report/**'] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Skript som körs i Node (miljöns setup.mjs och konfigen) får använda Nodes inbyggda saker.
  { files: ['**/*.mjs', 'playwright.config.ts'], languageOptions: { globals: globals.node } },

  // Testerna: Playwrights egna regler, till exempel förbud mot fasta väntetider (waitForTimeout)
  // och krav på att varje test har en kontroll (expect).
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error', // en fast väntan är aldrig rätt: vänta på bevis i stället
      'playwright/no-networkidle': 'error', // Playwrights egna rekommendation: vänta inte på "networkidle"
      'playwright/no-force-option': 'error', // force: true klickar trots att elementet inte går att använda
    },
  },
);
