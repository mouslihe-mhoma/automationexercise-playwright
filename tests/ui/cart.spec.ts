import { test, expect } from '../../src/fixtures';
import { formatPrice, parsePrice } from '../../src/data/price';

test.describe('Panier', () => {
  test('les produits ajoutés apparaissent avec le bon prix, la bonne quantité et le bon total', async ({
    productsPage,
    cartPage,
  }) => {
    const blueTop = 'Blue Top';
    const menTshirt = 'Men Tshirt';

    await productsPage.goto();
    // Prix lus sur le catalogue plutôt qu'écrits en dur : le test vérifie la cohérence
    // catalogue → panier, et ne casse pas si le site change ses prix.
    const blueTopPrice = parsePrice(await productsPage.priceOf(blueTop));
    const menTshirtPrice = parsePrice(await productsPage.priceOf(menTshirt));

    await test.step('ajout de 2 × Blue Top et 1 × Men Tshirt', async () => {
      await productsPage.addToCart(blueTop);
      await productsPage.addToCart(blueTop);
      await productsPage.addToCart(menTshirt);
    });

    await cartPage.goto();
    await expect(cartPage.rows).toHaveCount(2);

    await test.step('Blue Top : quantité cumulée à 2, total = 2 × prix', async () => {
      const line = cartPage.line(blueTop);
      await expect(line.price).toHaveText(formatPrice(blueTopPrice));
      await expect(line.quantity).toHaveText('2');
      await expect(line.total).toHaveText(formatPrice(2 * blueTopPrice));
    });

    await test.step('Men Tshirt : quantité 1, total = prix', async () => {
      const line = cartPage.line(menTshirt);
      await expect(line.price).toHaveText(formatPrice(menTshirtPrice));
      await expect(line.quantity).toHaveText('1');
      await expect(line.total).toHaveText(formatPrice(menTshirtPrice));
    });
  });
});
