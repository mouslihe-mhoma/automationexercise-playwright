import { test, expect } from '../../src/fixtures';
import type { ApiBody } from '../../src/api/client';
import { buildUser, type NewUser } from '../../src/data/user';

interface UserDetailBody extends ApiBody {
  user: Record<string, string | number>;
}

test.describe('Cycle de vie d’un compte (/api/createAccount, getUserDetailByEmail, deleteAccount)', () => {
  let user: NewUser;

  test.beforeEach(() => {
    user = buildUser();
  });

  // Filet de sécurité : si le test échoue avant la suppression, le compte ne reste pas sur le site.
  // Sans effet si le compte a déjà été supprimé (le site répond alors 404).
  test.afterEach(async ({ api }) => {
    await api.delete('/api/deleteAccount', { email: user.email, password: user.password });
  });

  test('un compte créé est consultable, puis introuvable après suppression', async ({ api }) => {
    await test.step('création', async () => {
      const { body } = await api.post('/api/createAccount', { ...user });
      expect(body).toEqual({ responseCode: 201, message: 'User created!' });
    });

    await test.step('consultation : les données renvoyées sont celles envoyées', async () => {
      const { body } = await api.get<UserDetailBody>('/api/getUserDetailByEmail', {
        email: user.email,
      });
      expect(body.responseCode).toBe(200);
      // Les noms de champs diffèrent entre l'envoi et la lecture (birth_date → birth_day, etc.).
      expect(body.user).toMatchObject({
        name: user.name,
        email: user.email,
        title: user.title,
        birth_day: user.birth_date,
        birth_month: user.birth_month,
        birth_year: user.birth_year,
        first_name: user.firstname,
        last_name: user.lastname,
        company: user.company,
        address1: user.address1,
        address2: user.address2,
        country: user.country,
        state: user.state,
        city: user.city,
        zipcode: user.zipcode,
      });
    });

    await test.step('suppression', async () => {
      const { body } = await api.delete('/api/deleteAccount', {
        email: user.email,
        password: user.password,
      });
      expect(body).toEqual({ responseCode: 200, message: 'Account deleted!' });
    });

    await test.step('le compte supprimé est introuvable', async () => {
      const { body } = await api.get('/api/getUserDetailByEmail', { email: user.email });
      expect(body).toEqual({
        responseCode: 404,
        message: 'Account not found with this email, try another email!',
      });
    });
  });
});
