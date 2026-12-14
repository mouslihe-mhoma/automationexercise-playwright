import { test, expect } from '../../src/fixtures';

test.describe('Connexion', () => {
  test('un utilisateur existant se connecte et voit son nom dans l’en-tête', async ({
    apiUser, // compte préparé par l'API : l'inscription n'est pas l'objet de ce test
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(apiUser.email, apiUser.password);

    // L'en-tête est commun à toutes les pages (BasePage) : on le lit ici sur la page d'accueil,
    // où le site redirige après la connexion.
    await expect(loginPage.loggedInAs).toHaveText(`Logged in as ${apiUser.name}`);
    // Le lien « Logout » n'existe que pour un utilisateur connecté. On ne vérifie pas l'URL :
    // la relance réseau suit les redirections elle-même, page.url() reste donc « /login ».
    await expect(loginPage.logoutLink).toBeVisible();
  });
});
