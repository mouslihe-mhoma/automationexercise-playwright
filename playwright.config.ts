import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  // Le site public renvoie parfois des 503 « heavy load » : on relance en CI seulement,
  // pour qu'en local un échec reste visible du premier coup.
  retries: isCI ? 2 : 0,
  // Site partagé et lent (~2 s par requête) : on limite la charge qu'on lui impose.
  workers: isCI ? 2 : 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }], ['list']]
    : [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'https://automationexercise.com',
    // Le site expose des attributs data-qa : page.getByTestId('login-email') les cible directement.
    testIdAttribute: 'data-qa',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      // Tests d'API : utilisent uniquement la fixture `request`, aucun navigateur n'est lancé.
      name: 'api',
      testDir: './tests/api',
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
