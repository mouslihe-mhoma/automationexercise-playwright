import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly rows: Locator;

  constructor(page: Page) {
    super(page);
    // Pas de data-qa sur le panier : on part de l'id stable du tableau, puis line() retrouve une ligne
    // par le lien portant le nom du produit.
    this.rows = page.locator('#cart_info_table tbody tr');
  }

  async goto(): Promise<void> {
    await this.page.goto('/view_cart');
  }

  /** Cellules d'une ligne du panier, retrouvée par le nom exact du produit. */
  line(name: string) {
    const row = this.rows.filter({
      has: this.page.getByRole('link', { name, exact: true }),
    });
    return {
      row,
      price: row.locator('.cart_price'),
      quantity: row.locator('.cart_quantity'),
      total: row.locator('.cart_total'),
    };
  }
}
