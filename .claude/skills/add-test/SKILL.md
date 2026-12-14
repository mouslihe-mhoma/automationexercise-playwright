---
name: add-test
description: Ajoute un test UI ou API à ce projet en suivant toute la chaîne - analyse de la fonctionnalité ou de la route, proposition de cas de test, choix de l'utilisateur, automatisation, vérification de stabilité. À utiliser dès qu'on demande d'ajouter, écrire ou automatiser un test.
argument-hint: <route API ou fonctionnalité UI, ex. "/api/searchProduct" ou "panier">
---

# Ajouter un test

Cible demandée : **$ARGUMENTS**

Si la cible est vide ou ambiguë (route inconnue, fonctionnalité floue), demande à l'utilisateur de préciser
avant toute chose.

Suis les étapes dans l'ordre. **N'écris aucun fichier de test avant l'étape 4.**

## 1. Préparer

- Lis `CLAUDE.md` : conventions, règles API et UI, données de test.
- Liste les tests existants (`tests/api`, `tests/ui`) et repère ce qui couvre déjà la cible,
  pour ne pas proposer un doublon.
- Repère ce qui est réutilisable : fixtures (`src/fixtures.ts`), page objects (`src/pages/`), fabriques (`src/data/`).

## 2. Analyser la cible (sur le vrai site, ne rien supposer)

**Route API**

- Lis sa description sur https://automationexercise.com/api_list (méthode, paramètres, réponse attendue).
- Appelle-la réellement avec un script Node jetable hors du repo (`fetch`, UTF-8 garanti ; curl sous Windows peut
  corrompre les accents) : un appel nominal et au moins deux appels en erreur (paramètre manquant, valeur invalide,
  mauvaise méthode).
- Un 503 « heavy load » ou une page HTML pendant l'analyse n'est pas un résultat : relance l'appel avant de conclure.
- Relève pour chaque appel : code HTTP, `responseCode`, `message`, forme du corps.
- Signale tout écart avec la documentation : c'est souvent là que se trouve le cas de test le plus utile.

**Fonctionnalité UI**

- Ouvre la page avec le MCP Playwright (ou lis son HTML si le MCP n'est pas disponible). Ce navigateur n'utilise
  pas nos fixtures : la modale de consentement et les pubs y apparaissent, mais sont bloquées dans les tests.
- Relève le parcours utilisateur, les attributs `data-qa`, les messages affichés, les éléments dupliqués ou cachés.
- Identifie les sources d'instabilité : chargements lents, modales, éléments au survol, données partagées.
- Repère les données à préparer et si elles peuvent l'être par l'API.

Résume l'analyse en quelques lignes, en séparant **observé** et **supposé**.

## 3. Proposer les cas

Propose **4 à 6 cas** dans un tableau :

| ID | Cas | Type (nominal / négatif / limite / bout en bout) | Intérêt | Données nécessaires | Assertions clés | Risque d'instabilité |

Puis donne **ta recommandation** (un cas) en une ou deux phrases : valeur métier, risque couvert, coût.

**STOP : demande à l'utilisateur quel cas automatiser** (outil AskUserQuestion si disponible).
Attends sa réponse. Ne choisis pas à sa place.

## 4. Automatiser le cas retenu

- Fichier : `tests/api/<route>.spec.ts` ou `tests/ui/<fonctionnalité>.spec.ts` (ajoute au fichier s'il existe).
- Importe `test` et `expect` depuis `src/fixtures.ts`.
- **API** : fixture `api` ; asserte `body.responseCode` ET `body.message` (ou les données) ; vérifie le contenu,
  pas seulement la forme.
- **Listes** (résultats de recherche, catalogue, panier…) : vérifie les deux sens, rien en trop ET rien de
  manquant. Calcule le résultat attendu à partir d'une source (ex. `GET /api/productsList`) plutôt que de
  seulement contrôler chaque élément reçu : une liste incomplète mais pertinente passerait sinon.
- **UI** : crée ou complète le page object dans `src/pages/` et déclare-le en fixture dans `src/fixtures.ts`
  (seule modification autorisée de ce fichier) ; sélecteurs selon la priorité de `CLAUDE.md` ;
  assertions web-first (`toBeVisible`, `toHaveText`…) dans le test, jamais dans le page object.
- **Assertions positives** : vérifie un élément qui n'existe que dans l'état attendu (ex. lien « Logout » après
  connexion) plutôt qu'une absence (`toBeHidden`), vraie aussi sur une page d'erreur.
- Données : selon `CLAUDE.md` (fixture `apiUser` en général ; création dans le test et suppression en
  `afterEach` si la création est l'objet du test). Tout ce qui est créé doit être supprimé.
- Utilise `test.step()` pour découper un scénario de plus de 3 actions : le rapport reste lisible.
- Si tu as besoin de modifier autre chose, vérifie la liste « À ne pas faire sans accord » de `CLAUDE.md`
  (code commun, configuration de l'agent et des outils, dépendances) et **demande d'abord**.

## 5. Vérifier

1. `npm run typecheck` et `npm run lint` : zéro erreur. Puis `npm run format` et `npm run format:check` : la CI
   vérifie aussi le format.
2. `npx playwright test <fichier> --repeat-each=3 --retries=0` : 3 passages sur 3.
3. **En mode CI** : relance la même commande avec la variable `CI=1` (PowerShell : `$env:CI='1'`, puis
   `Remove-Item Env:CI`). La config CI change les workers et le parallélisme : un test stable en local peut y
   échouer (vécu sur le panier). Garde `--retries=0` : les relances de la CI masqueraient l'instabilité.
4. **Le test sait échouer** : pour **chaque** assertion ajoutée, modifie temporairement la valeur attendue (ou
   place l'assertion là où elle doit être fausse), relance, constate l'échec et la lisibilité du message, puis
   annule la modification. Pour une liste, vérifie les deux sens (un élément en trop, un élément manquant).
   Un test qui ne peut pas échouer ne protège rien.
5. Si un passage échoue, cherche la cause et corrige-la. La trace est conservée pour tout test en échec
   (`npx playwright show-trace test-results/<test>/trace.zip`) ; les annotations sont dans le rapport
   (`npm run report`). N'ajoute jamais `waitForTimeout` ni de retry pour masquer le problème. Un 503 relancé
   est normal ; une indisponibilité du site (messages d'erreur API et annotations UI listés dans `CLAUDE.md`)
   est à signaler, jamais à contourner.

## 6. Rendre compte

Réponds avec :

- le cas automatisé et le fichier créé ou modifié ;
- les choix faits (données, sélecteurs, assertions) et pourquoi ;
- le résultat des vérifications de l'étape 5 ;
- les risques restants et les cas non retenus qui mériteraient d'être ajoutés plus tard.

Si `NOTES_AGENT.md` existe, ajoute-y une courte entrée : cible, cas proposés, cas retenu, problèmes rencontrés.
Ne committe pas : l'utilisateur relit d'abord.
