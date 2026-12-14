# Conventions du projet

Tests automatisés Playwright + TypeScript de https://automationexercise.com (UI et API).
Pour ajouter un test, utiliser la skill `/add-test`.

## Commandes

- `npm test` : tous les tests ; `npm run test:api` / `npm run test:ui` : un seul projet.
- `npx playwright test <fichier> --repeat-each=3` : vérifier la stabilité d'un test.
- `npm run typecheck`, `npm run lint`, `npm run format` : à passer avant tout commit.

## Structure

- `tests/api/` : tests d'API, projet `api`, **jamais de navigateur** (pas de fixture `page`).
- `tests/ui/` : tests d'interface, projet `ui`.
- `src/fixtures.ts` : **toujours importer `test` et `expect` depuis ce fichier**, pas depuis `@playwright/test`.
- `src/api/client.ts` : client API (fixture `api`).
- `src/data/` : fabriques de données de test (`buildUser`).
- `src/pages/` : page objects (fixtures déclarées dans `src/fixtures.ts`).

Un fichier de test par fonctionnalité ou par route : `tests/api/search-product.spec.ts`, `tests/ui/cart.spec.ts`.
Titres des tests en français, décrivant le comportement attendu ; identifiants de code en anglais.

## Règles API (comportement réel du site, vérifié)

- Le code HTTP est **toujours 200**. Asserter `body.responseCode` et `body.message`, jamais `httpStatus` seul.
- Passer par la fixture `api` : elle envoie les paramètres en form-urlencoded (un corps JSON est ignoré),
  parse le JSON malgré le `Content-Type: text/html`, et relance sur 503 « heavy load ».
- Vérifier les **données** quand c'est pertinent (contenu, cohérence), pas seulement la forme de la réponse.

## Règles UI

- Page objects légers : une classe par page, `constructor(private readonly page: Page)`, locators en
  propriétés `readonly`, méthodes pour les actions métier. **Les assertions restent dans les tests.**
- Chaque page étend `BasePage` et expose `goto()`. Ne jamais appeler `page.goto` directement dans un test.
- Les 503 du site sont relancés au niveau réseau par la fixture `context` (`src/network/site-traffic.ts`),
  pour les pages, les formulaires et les appels AJAX : ne pas ajouter de relance dans les page objects.
- Priorité des sélecteurs : `getByTestId` (attribut `data-qa`) > `getByRole` / `getByLabel` / `getByPlaceholder`
  > texte > CSS en dernier recours, commenté.
- Interdits : `waitForTimeout`, `force: true` sans justification, sélecteurs positionnels (`nth`) sans commentaire.
- Pubs, modale de consentement et images produits sont bloquées par la fixture `context` : ne pas les gérer
  dans les tests, et ne pas asserter sur les images produits.

## Données de test

- Le site est partagé par tous ses visiteurs : emails uniques via `buildUser()`, jamais de compte en dur.
- Tout compte créé est supprimé : utiliser la fixture `apiUser` (création et suppression par l'API).
- Préparer les données par l'API plutôt que par l'UI quand l'UI n'est pas l'objet du test.

## À ne pas faire sans accord

- Modifier `playwright.config.ts`, `src/fixtures.ts` ou `src/api/client.ts`.
- Ajouter une dépendance.
- `git push`.
