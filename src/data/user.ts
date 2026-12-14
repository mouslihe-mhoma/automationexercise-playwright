import { randomUUID } from 'node:crypto';

/** Champs attendus par POST /api/createAccount (et PUT /api/updateAccount). */
export interface NewUser {
  name: string;
  email: string;
  password: string;
  title: 'Mr' | 'Mrs' | 'Miss';
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
}

/**
 * Construit un utilisateur avec un email unique : le site est partagé par tous ses visiteurs,
 * un email fixe entrerait en collision avec d'autres exécutions (« Email already exists! »).
 */
export function buildUser(overrides: Partial<NewUser> = {}): NewUser {
  const id = randomUUID().slice(0, 8);
  return {
    name: `QA ${id}`,
    email: `qa.${Date.now()}.${id}@example.com`,
    password: `Pw-${randomUUID()}`,
    title: 'Mrs',
    birth_date: '15',
    birth_month: '6',
    birth_year: '1992',
    firstname: 'Alice',
    lastname: 'Martin',
    company: 'QA Corp',
    address1: '10 rue de la Paix',
    address2: 'Bâtiment B',
    country: 'Canada',
    zipcode: 'H2X 1Y4',
    state: 'Québec',
    city: 'Montréal',
    mobile_number: '5145550100',
    ...overrides,
  };
}
