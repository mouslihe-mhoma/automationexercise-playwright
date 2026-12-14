import { test, expect } from '../../src/fixtures';

test.describe('/api/productsList', () => {
  test('refuse la méthode POST avec un responseCode 405', async ({ api }) => {
    const { body } = await api.post('/api/productsList');

    // Le serveur répond HTTP 200 même ici : seul le corps signale l'erreur.
    // Une assertion sur le statut HTTP (ou response.ok()) laisserait passer ce cas.
    expect(body).toEqual({
      responseCode: 405,
      message: 'This request method is not supported.',
    });
  });
});
