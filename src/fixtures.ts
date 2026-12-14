import { test as base, expect } from '@playwright/test';
import { ApiClient } from './api/client';
import { buildUser, type NewUser } from './data/user';
import { CartPage } from './pages/CartPage';
import { LoginPage } from './pages/LoginPage';
import { ProductsPage } from './pages/ProductsPage';
import { setUpSiteTraffic } from './network/site-traffic';

interface Fixtures {
  /** Client API prêt à l'emploi (form-urlencoded, parsing JSON, retry sur 503). */
  api: ApiClient;
  /** Utilisateur créé par l'API avant le test et supprimé après, quel que soit le résultat. */
  apiUser: NewUser;
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
}

export const test = base.extend<Fixtures>({
  context: async ({ context }, use) => {
    // Relance sur 503, blocage des images produits, des pubs et de la modale de consentement.
    await setUpSiteTraffic(context);
    await use(context);
    // Une requête encore en cours de relance à la fin du test ne doit pas faire échouer le teardown.
    await context.unrouteAll({ behavior: 'ignoreErrors' });
  },

  api: async ({ request }, use) => {
    await use(new ApiClient(request));
  },

  apiUser: async ({ api }, use) => {
    const user = buildUser();
    const created = await api.post('/api/createAccount', { ...user });
    expect(created.body, 'création du compte de test').toMatchObject({
      responseCode: 201,
      message: 'User created!',
    });

    await use(user);

    const deleted = await api.delete('/api/deleteAccount', {
      email: user.email,
      password: user.password,
    });
    expect(deleted.body.responseCode, 'suppression du compte de test').toBe(200);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },

  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
});

export { expect };
