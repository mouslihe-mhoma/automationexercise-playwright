import type { Locator, Page } from '@playwright/test';

/**
 * Éléments communs à toutes les pages du site.
 * Les 503 « heavy load » sont relancés au niveau réseau (src/network/site-traffic.ts) :
 * les page objects n'ont pas à s'en soucier.
 */
export abstract class BasePage {
  /** Lien d'en-tête « Logged in as <nom> », présent uniquement une fois connecté. */
  readonly loggedInAs: Locator;

  constructor(protected readonly page: Page) {
    // Le texte du lien commence par un espace (après l'icône) : pas d'ancrage « ^ » possible.
    this.loggedInAs = page.locator('.shop-menu').getByText('Logged in as');
  }

  /** Ouvre la page. */
  abstract goto(): Promise<void>;
}
