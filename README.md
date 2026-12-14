# Tests automatisés de automationexercise.com

Tests d'interface et d'API de [automationexercise.com](https://automationexercise.com) avec Playwright et TypeScript.

La démarche et le travail avec l'agent IA sont décrits dans [`DEMARCHE.md`](DEMARCHE.md).

## Prérequis

- Node.js 20.19+, 22.13+ ou 24+ (minimum requis par ESLint 10 ; la CI utilise Node 22)
- Accès Internet (les tests visent le site public)

## Installation

```bash
npm ci
npx playwright install chromium
```

Sous Linux, ajouter `--with-deps` pour installer aussi les bibliothèques système du navigateur (comme la CI) :
`npx playwright install --with-deps chromium`.

## Lancer les tests

| Commande                       | Effet                                    |
| ------------------------------ | ---------------------------------------- |
| `npm test`                     | Tous les tests                           |
| `npm run test:api`             | Tests d'API uniquement (sans navigateur) |
| `npm run test:ui`              | Tests d'interface uniquement             |
| `npx playwright test --headed` | Voir le navigateur pendant l'exécution   |
| `npm run report`               | Ouvrir le dernier rapport HTML           |
| `npm run typecheck`            | Vérification des types                   |
| `npm run lint`                 | Lint (dont les règles Playwright)        |
| `npm run format`               | Formatage (la CI vérifie le format)      |

## Ce qui est testé

| Fichier                            | Test                                                                                                           | Type              |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------- |
| `tests/api/products-list.spec.ts`  | POST sur la liste des produits est refusé (`responseCode` 405)                                                 | API, négatif      |
| `tests/api/search-product.spec.ts` | La recherche renvoie exactement les produits du catalogue qui correspondent au terme (`jean`, `top`, `tshirt`) | API, nominal      |
| `tests/api/account.spec.ts`        | Cycle de vie d'un compte : création, consultation, connexion, suppression, compte introuvable                  | API, bout en bout |
| `tests/ui/login.spec.ts`           | Un utilisateur créé par l'API se connecte et voit son nom                                                      | UI                |
| `tests/ui/cart.spec.ts`            | Panier : produits, prix, quantité cumulée et total par ligne                                                   | UI                |

## Structure

```
src/
  api/client.ts      client API (form-urlencoded, parsing JSON, relance sur 503)
  data/              fabriques de données (utilisateur unique, prix)
  network/           trafic du navigateur de test (relance sur 503, blocages, signalement des pannes du site)
  pages/             page objects (BasePage, LoginPage, ProductsPage, CartPage)
  fixtures.ts        fixtures Playwright : api, apiUser, page objects, navigateur préparé (network/)
tests/
  api/               projet Playwright « api »
  ui/                projet Playwright « ui » (Chrome)
.github/workflows/   intégration continue
.claude/             configuration de l'agent IA (skill add-test, permissions)
.mcp.json            serveur MCP Playwright de l'agent (version fixée)
CLAUDE.md            conventions du projet, lues par l'agent
```

## Particularités du site prises en compte

- **L'API répond toujours HTTP 200** : le vrai statut est dans le champ `responseCode` du corps. Les tests
  vérifient `responseCode` et `message`, jamais le seul code HTTP.
- **Réponses JSON servies en `text/html`** et **paramètres attendus en form-urlencoded** : gérés par `ApiClient`.
- **Surcharge ponctuelle (HTTP 503 « heavy load »)**, sur l'API, les pages, les formulaires et les appels AJAX :
  relance ciblée sur ce seul code (3 tentatives, tracées dans le rapport sous `retry-503`) dans `ApiClient` et,
  pour le navigateur, au niveau réseau (`src/network/site-traffic.ts`). Plus 2 relances Playwright en CI.
  Si les 3 tentatives échouent, ou en cas de coupure réseau, le rapport l'indique (`site-indisponible`,
  `erreur-reseau`).
- **Publicités, modale de consentement et images produits** : bloquées dans le navigateur de test. Les images
  (~34 par page) sont inutiles aux tests et bloquer leur chargement allège la charge imposée au site.
- **Page anti-robot ou accès refusé (HTTP 403) ponctuels, surtout sur les machines de CI** : côté API, message
  d'erreur explicite indiquant que ce n'est pas une régression, page complète jointe au rapport ; côté navigateur,
  annotation `site-indisponible` dans le rapport. Une relance du job suffit en général.
- **Site partagé par tous ses visiteurs** : emails uniques à chaque exécution, comptes supprimés après chaque test.

## Intégration continue

Le workflow `.github/workflows/tests.yml` s'exécute à chaque push sur `main`, sur les pull requests, à la
demande et chaque jour ouvré à 6 h UTC (le site peut changer sans modification du dépôt).

1. **Qualité** : typecheck, lint (dont `eslint-plugin-playwright`), format.
2. **Tests API** et **Tests UI**, en parallèle.

Les rapports HTML (avec traces, captures et vidéos des échecs) sont publiés en artefacts `rapport-api` et `rapport-ui`.

## Ajouter un test avec l'agent IA

Le dépôt contient une skill Claude Code : [`.claude/skills/add-test/SKILL.md`](.claude/skills/add-test/SKILL.md).

```
/add-test /api/searchProduct
/add-test panier
```

Elle analyse la cible sur le vrai site, propose plusieurs cas de test, **attend le choix de l'utilisateur**,
automatise le cas retenu selon les conventions de [`CLAUDE.md`](CLAUDE.md), puis vérifie sa stabilité
(3 passages, y compris en mode CI) et sa capacité à échouer.
