import { test, expect } from '../../src/fixtures';

test.describe('Connexion', () => {
  test('un utilisateur existant se connecte et voit son nom dans l’en-tête', async ({
    apiUser, // compte préparé par l'API : l'inscription n'est pas l'objet de ce test
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(apiUser.email, apiUser.password);

    await expect(loginPage.loggedInAs).toHaveText(`Logged in as ${apiUser.name}`);
    await expect(loginPage.loginButton).toBeHidden();
  });
});
