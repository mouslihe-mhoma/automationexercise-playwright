# Conventions du projet

Tests automatisés Playwright + TypeScript de https://automationexercise.com (UI et API).
Pour ajouter un test, utiliser la skill `/add-test`.

## Commandes

- `npm test` : tous les tests ; `npm run test:api` / `npm run test:ui` : un seul projet.
- `npx playwright test <fichier> --repeat-each=3` : vérifier la stabilité d'un test.
- `npm run typecheck`, `npm run lint`, `npm run format` : à passer avant tout commit
  (la CI vérifie le format avec `npm run format:check`).

## Structure

- `tests/api/` : tests d'API, projet `api`, **jamais de navigateur** (pas de fixture `page`).
- `tests/ui/` : tests d'interface, projet `ui`.
- `src/fixtures.ts` : **toujours importer `test` et `expect` depuis ce fichier**, pas depuis `@playwright/test`.
- `src/api/client.ts` : client API (fixture `api`).
- `src/network/site-traffic.ts` : préparation du navigateur de test (relance sur 503, blocages, signalement
  d'une indisponibilité du site), appliquée par la fixture `context`.
- `src/data/` : fabriques et utilitaires de données (`buildUser`, `parsePrice`, `formatPrice`).
- `src/pages/` : page objects (fixtures déclarées dans `src/fixtures.ts`).

Un fichier de test par fonctionnalité ou par route : `tests/api/search-product.spec.ts`, `tests/ui/cart.spec.ts`.
Titres des tests en français, décrivant le comportement attendu ; identifiants de code en anglais.

## Règles API (comportement réel du site, vérifié)

- Le code HTTP est **toujours 200**. Asserter `body.responseCode` et `body.message`, jamais `httpStatus` seul.
- Passer par la fixture `api` : elle envoie les paramètres en form-urlencoded (un corps JSON est ignoré),
  parse le JSON malgré le `Content-Type: text/html`, et relance sur 503 « heavy load ».
- Vérifier les **données** quand c'est pertinent (contenu, cohérence), pas seulement la forme de la réponse.
- Une erreur « page HTML au lieu de la réponse JSON », « accès refusé par le site (HTTP 403) » ou « site
  surchargé (HTTP 503) après N tentatives » signale une indisponibilité du site (anti-robot, surcharge), pas une
  régression : la signaler, ne jamais modifier le test ni ajouter de relance pour la contourner.

## Règles UI

- Page objects légers : une classe par page, qui étend `BasePage`. `page` est déclarée dans `BasePage`
  (`protected readonly`) ; chaque page fait `constructor(page: Page) { super(page); … }`. Locators en
  propriétés `readonly`, méthodes pour les actions métier. **Les assertions restent dans les tests.**
- Les éléments communs à toutes les pages (en-tête : `loggedInAs`, `logoutLink`) sont dans `BasePage` :
  les réutiliser, ne pas les redéclarer dans une page.
- Chaque page expose `goto()`. Ne jamais appeler `page.goto` directement dans un test.
- Les 503 du site sont relancés au niveau réseau par la fixture `context` (`src/network/site-traffic.ts`),
  pour les pages, les formulaires et les appels AJAX : ne pas ajouter de relance dans les page objects.
- Cette relance suit elle-même les redirections : après une redirection (ex. connexion), `page.url()` reste
  l'URL d'origine. **Ne pas asserter l'URL après une redirection** ; vérifier un élément de la page d'arrivée.
- Avant de corriger un test UI en échec (souvent un délai dépassé), lire les annotations du rapport : une
  annotation `site-indisponible` (503 persistant, page anti-robot) ou `erreur-reseau` signale une indisponibilité
  du site, pas une régression. La signaler ; ne jamais modifier le test, allonger un délai ni ajouter de relance.
- Priorité des sélecteurs : `getByTestId` (attribut `data-qa`) > `getByRole` / `getByLabel` / `getByPlaceholder`
  > texte > CSS en dernier recours, commenté.
- Interdits : `waitForTimeout`, `force: true` sans justification, sélecteurs positionnels (`nth`) sans commentaire.
  Les deux premiers sont rejetés par le lint, dans les tests comme dans les page objects.
- Pubs, modale de consentement et images produits sont bloquées par la fixture `context` : ne pas les gérer
  dans les tests, et ne pas asserter sur les images produits.

## Données de test

- Le site est partagé par tous ses visiteurs : emails uniques via `buildUser()`, jamais de compte en dur.
- Tout compte créé est supprimé. Cas général : fixture `apiUser` (création et suppression par l'API).
  Exception : si la création du compte est l'objet du test, créer le compte dans le test et le supprimer dans
  un `afterEach` (voir `tests/api/account.spec.ts`).
- Préparer les données par l'API plutôt que par l'UI quand l'UI n'est pas l'objet du test.

## À ne pas faire sans accord

- Modifier `playwright.config.ts`, `src/api/client.ts`, `src/network/site-traffic.ts` ou `src/fixtures.ts`.
  Seule exception : déclarer dans `src/fixtures.ts` la fixture d'un nouveau page object.
- Modifier la configuration de l'agent et des outils : `.claude/settings.json` (permissions, dont l'interdiction
  de `git push`), `.mcp.json`, `eslint.config.mjs`, `.github/workflows/`.
- Ajouter une dépendance ou changer sa version.
- `git push`.
