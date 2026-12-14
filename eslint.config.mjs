import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';

export default defineConfig(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'eslint.config.mjs'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      // Un `await` oublié sur une action Playwright est la première source de tests instables.
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-focused-test': 'error',
    },
  },
  {
    // Page objects et utilitaires : c'est ici que se font les clics et les saisies. On y applique les
    // règles Playwright qui ont du sens hors d'un test (pas « un test doit contenir une assertion »).
    files: ['src/**/*.ts'],
    plugins: { playwright },
    rules: {
      // Interdits de CLAUDE.md, en erreur comme dans les tests.
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-page-pause': 'warn',
      'playwright/no-element-handle': 'warn',
      'playwright/no-eval': 'warn',
    },
  },
  prettier,
);
