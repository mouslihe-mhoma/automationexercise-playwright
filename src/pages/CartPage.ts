import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly rows: Locator;

  constructor(page: Page) {
    super(page);
    // Pas de data-qa sur le panier : le tableau a un id stable, chaque ligne un id « product-<id> ».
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
