import { test, expect } from '../../src/fixtures';
import type { ApiBody } from '../../src/api/client';

interface Product {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: { usertype: { usertype: string }; category: string };
}

interface SearchBody extends ApiBody {
  products: Product[];
}

/**
 * Règle observée (non documentée) : un produit est trouvé si son nom OU sa catégorie contient le terme,
 * sans tenir compte de la casse. Ex. « tshirt » trouve « Pure Cotton V-Neck T-Shirt » par sa catégorie « Tshirts ».
 */
function matchesTerm(product: Product, term: string): boolean {
  const needle = term.toLowerCase();
  return (
    product.name.toLowerCase().includes(needle) ||
    product.category.category.toLowerCase().includes(needle)
  );
}

// « jean » : correspondance par le nom ; « top » et « tshirt » : certains résultats ne sont trouvés que par la catégorie.
const terms = ['jean', 'top', 'tshirt'];

test.describe('/api/searchProduct', () => {
  for (const term of terms) {
    test(`« ${term} » : chaque produit trouvé contient le terme dans son nom ou sa catégorie`, async ({
      api,
    }) => {
      const { body } = await api.post<SearchBody>('/api/searchProduct', { search_product: term });

      expect(body.responseCode).toBe(200);
      expect(body.products.length, 'la recherche doit trouver au moins un produit').toBeGreaterThan(
        0,
      );

      // On liste les produits hors sujet plutôt qu'un simple booléen : en cas d'échec,
      // le rapport montre directement lesquels posent problème.
      const unrelated = body.products
        .filter((product) => !matchesTerm(product, term))
        .map((product) => `${product.name} [${product.category.category}]`);
      expect(unrelated, `produits sans rapport avec « ${term} »`).toEqual([]);
    });
  }
});
