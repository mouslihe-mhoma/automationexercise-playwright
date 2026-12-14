import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  // Les 503 « heavy load » sont déjà relancés de façon ciblée (client API, src/network/site-traffic.ts).
  // Ces relances de tests entiers sont un dernier filet pour les autres incidents passagers, en CI seulement :
  // en local, un échec reste visible du premier coup.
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
    // Trace conservée pour tout test en échec, même sans relance (local, ou --retries=0 comme dans la skill).
    // Pour les tests API, elle contient le détail des requêtes et des réponses.
    trace: 'retain-on-failure',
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
