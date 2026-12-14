import { test as base, expect } from '@playwright/test';
import { ApiClient } from './api/client';
import { buildUser, type NewUser } from './data/user';
import { CartPage } from './pages/CartPage';
import { LoginPage } from './pages/LoginPage';
import { ProductsPage } from './pages/ProductsPage';

/**
 * Domaines tiers bloqués dans les tests UI :
 * - googlesyndication / doubleclick : publicités et vignettes plein écran qui masquent la page ;
 * - fundingchoicesmessages : modale de consentement RGPD qui bloque toute interaction.
 * Les bloquer évite de dépendre du texte de la modale (variable selon la langue et la région).
 */
const BLOCKED_HOSTS = /googlesyndication\.com|doubleclick\.net|fundingchoicesmessages\.google\.com/;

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
    await context.route(BLOCKED_HOSTS, (route) => route.abort());
    await use(context);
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
