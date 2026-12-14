import { test, expect } from '../../src/fixtures';
import { formatPrice, parsePrice } from '../../src/data/price';

test.describe('Panier', () => {
  test('les produits ajoutés apparaissent avec le bon prix, la bonne quantité et le bon total par ligne', async ({
    productsPage,
    cartPage,
  }) => {
    const blueTop = 'Blue Top';
    const menTshirt = 'Men Tshirt';
    // Blue Top est ajouté deux fois : le panier doit cumuler la quantité sur une seule ligne.
    const blueTopQuantity = 2;

    await productsPage.goto();

    // Prix lus sur le catalogue plutôt qu'écrits en dur : le test vérifie la cohérence
    // catalogue → panier, et ne casse pas si le site change ses prix.
    const { blueTopPrice, menTshirtPrice } =
      await test.step('lecture des prix sur le catalogue', async () => ({
        blueTopPrice: parsePrice(await productsPage.priceOf(blueTop)),
        menTshirtPrice: parsePrice(await productsPage.priceOf(menTshirt)),
      }));

    await test.step(`ajout de ${blueTopQuantity} × Blue Top et 1 × Men Tshirt`, async () => {
      for (let i = 0; i < blueTopQuantity; i++) {
        await productsPage.addToCart(blueTop);
      }
      await productsPage.addToCart(menTshirt);
    });

    await cartPage.goto();
    // Chaque test démarre avec un navigateur neuf, donc un panier vide :
    // on attend exactement une ligne par produit distinct.
    await expect(cartPage.rows).toHaveCount(2);

    await test.step(`Blue Top : quantité cumulée à ${blueTopQuantity}, total = quantité × prix`, async () => {
      const line = cartPage.line(blueTop);
      await expect(line.price).toHaveText(formatPrice(blueTopPrice));
      await expect(line.quantity).toHaveText(String(blueTopQuantity));
      await expect(line.total).toHaveText(formatPrice(blueTopQuantity * blueTopPrice));
    });

    await test.step('Men Tshirt : quantité 1, total = prix', async () => {
      const line = cartPage.line(menTshirt);
      await expect(line.price).toHaveText(formatPrice(menTshirtPrice));
      await expect(line.quantity).toHaveText('1');
      await expect(line.total).toHaveText(formatPrice(menTshirtPrice));
    });
  });
});
