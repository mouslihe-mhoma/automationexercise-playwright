import { test, type Locator, type Page } from '@playwright/test';

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2_000;

/** Éléments et comportements communs à toutes les pages du site. */
export abstract class BasePage {
  /** Lien d'en-tête « Logged in as <nom> », présent uniquement une fois connecté. */
  readonly loggedInAs: Locator;

  constructor(protected readonly page: Page) {
    // Le texte du lien commence par un espace (après l'icône) : pas d'ancrage « ^ » possible.
    this.loggedInAs = page.locator('.shop-menu').getByText('Logged in as');
  }

  /**
   * Navigue vers `path` en relançant si le site répond 503 « heavy load »,
   * comme le fait le client API. Chaque relance est tracée dans le rapport.
   */
  protected async open(path: string): Promise<void> {
    for (let attempt = 1; ; attempt++) {
      const response = await this.page.goto(path);
      if (response?.status() !== 503) return;
      if (attempt === MAX_ATTEMPTS) {
        throw new Error(`${path} : site surchargé (503) après ${MAX_ATTEMPTS} tentatives`);
      }
      test.info().annotations.push({
        type: 'retry-503',
        description: `${path} : site surchargé, tentative ${attempt + 1}/${MAX_ATTEMPTS}`,
      });
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
    }
  }
}
