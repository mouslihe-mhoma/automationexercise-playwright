import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductsPage extends BasePage {
  /** Modale « Added! » affichée après chaque ajout au panier. */
  readonly addedModal: Locator;

  constructor(page: Page) {
    super(page);
    // Pas de data-qa ni de rôle « dialog » sur cette modale : on utilise son id, stable.
    this.addedModal = page.locator('#cartModal');
  }

  async goto(): Promise<void> {
    await this.page.goto('/products');
  }

  /** Carte d'un produit, retrouvée par son nom exact. */
  card(name: string): Locator {
    // Pas de data-qa sur cette page : on cible la zone .productinfo (visible) par le nom du produit.
    // Chaque carte contient aussi un calque .product-overlay qui duplique nom, prix et bouton.
    return this.page
      .locator('.product-image-wrapper')
      .filter({ has: this.page.locator('.productinfo').getByText(name, { exact: true }) });
  }

  /** Prix affiché sur la carte, ex. « Rs. 500 ». */
  async priceOf(name: string): Promise<string> {
    return (await this.card(name).locator('.productinfo h2').innerText()).trim();
  }

  /**
   * Ajoute un produit au panier puis ferme la modale de confirmation.
   * Le bouton visible est recouvert par le calque qui apparaît au survol : on survole la carte
   * et on clique le bouton du calque, comme le ferait un utilisateur.
   */
  async addToCart(name: string): Promise<void> {
    const card = this.card(name);
    await card.hover();
    await card.locator('.product-overlay').getByText('Add to cart').click();
    await this.addedModal.getByRole('button', { name: 'Continue Shopping' }).click();
    await this.addedModal.waitFor({ state: 'hidden' });
  }
}
