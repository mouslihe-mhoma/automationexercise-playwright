import { test, expect } from '../../src/fixtures';
import type { ApiBody } from '../../src/api/client';

interface Product {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: { usertype: { usertype: string }; category: string };
}

interface ProductsBody extends ApiBody {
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

const label = (product: Product) => `${product.name} [${product.category.category}]`;

// « jean » : correspondance par le nom ; « top » et « tshirt » : certains résultats ne sont trouvés que par la catégorie.
const terms = ['jean', 'top', 'tshirt'];

test.describe('/api/searchProduct', () => {
  for (const term of terms) {
    test(`« ${term} » : renvoie tous les produits dont le nom ou la catégorie contient le terme, et seulement eux`, async ({
      api,
    }) => {
      // Résultat attendu calculé à partir du catalogue complet : rien d'écrit en dur,
      // le test reste valable si le site ajoute ou retire des produits.
      const expected = await test.step('produits attendus d’après le catalogue', async () => {
        const { body } = await api.get<ProductsBody>('/api/productsList');
        expect(body.responseCode).toBe(200);
        return body.products.filter((product) => matchesTerm(product, term));
      });

      // Garde-fou : si aucun produit ne correspond, une recherche vide passerait sans rien prouver.
      expect(expected, `le catalogue doit contenir des produits « ${term} »`).not.toHaveLength(0);

      const { body } = await api.post<ProductsBody>('/api/searchProduct', { search_product: term });
      expect(body.responseCode).toBe(200);

      // Comparaison dans les deux sens : résultats hors sujet (en trop) et produits oubliés (manquants).
      // Les listes de noms rendent le rapport lisible en cas d'échec.
      const expectedIds = new Set(expected.map((product) => product.id));
      const foundIds = new Set(body.products.map((product) => product.id));
      expect({
        enTrop: body.products.filter((product) => !expectedIds.has(product.id)).map(label),
        manquants: expected.filter((product) => !foundIds.has(product.id)).map(label),
      }).toEqual({ enTrop: [], manquants: [] });
      // Pas de doublon dans les résultats.
      expect(body.products).toHaveLength(expected.length);
    });
  }
});
