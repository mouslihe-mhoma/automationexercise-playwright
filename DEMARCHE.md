# Démarche

## Comment je m'y suis pris

J'ai fait le projet avec Claude Code, en partant d'un dossier vide. Plutôt que de lui demander directement les
tests, j'ai d'abord écrit avec lui un prompt de cadrage. Le travail était découpé en phases (exploration, socle,
skill, tests, CI) et il devait s'arrêter à la fin de chacune pour que je valide. Quand il y avait un choix de
conception, il me présentait les options et je tranchais. Ça ralentit un peu, mais je savais à chaque moment ce qui
avait été fait et pourquoi.

La configuration de l'agent est dans le dépôt : `CLAUDE.md` pour les conventions, `.claude/settings.json` pour les
permissions (il peut lancer les tests, mais pas pousser) et `.mcp.json` pour qu'il puisse ouvrir le vrai site.

## D'abord regarder le site

Avant d'écrire une seule assertion, l'agent a appelé les 14 routes et ouvert les pages. C'était utile, parce que le
site réserve quelques surprises. L'API répond 200 même en cas d'erreur : le vrai code est dans le champ
`responseCode` du JSON, donc un test qui vérifie `response.ok()` passe à côté de tout. Le JSON arrive en
`text/html`, les POST attendent du form-urlencoded, et le site tombe régulièrement en 503 « heavy load ». Côté
navigateur, une modale RGPD bloque toute la page.

Sur la treizaine de cas proposés, j'ai gardé trois tests d'API (le 405 caché derrière un 200, la pertinence de la
recherche, le cycle de vie complet d'un compte) et deux tests UI (la connexion et le panier). Pour la connexion, le
compte est créé par l'API, pour que le test ne dépende pas du formulaire d'inscription.

## La skill add-test

La skill (`.claude/skills/add-test/SKILL.md`) reprend le même principe en plus court : analyser la route ou la
page sur le vrai site, proposer quelques cas, attendre que je choisisse, puis écrire le test. Elle impose aussi deux vérifications : le test doit passer
trois fois de suite, et il doit savoir échouer (on fausse la valeur attendue pour voir s'il casse).

Je l'ai utilisée pour le test de recherche (`tests/api/search-product.spec.ts`). L'analyse a montré que la
recherche porte aussi sur la catégorie, pas seulement sur le nom, et qu'une recherche vide renvoie tout le
catalogue alors qu'un paramètre absent renvoie une erreur. Sur les cinq cas proposés, j'ai pris celui qui vérifie
la pertinence des résultats.

À la fin du projet, j'ai relu chaque test et la skill avec l'agent. La skill a été enrichie avec les erreurs
rencontrées en route : vérification en mode CI sans relance, listes vérifiées dans les deux sens (rien en trop,
rien de manquant), assertions positives plutôt qu'une simple absence. Le prochain test profitera de ce qu'on a
appris sur les précédents.

## Ce qui a coincé

Le plus intéressant a été le passage en CI. En local, tout passait. En simulant la CI, le test du panier échouait à
chaque fois. La trace montrait que l'appel AJAX d'ajout au panier tombait en 503, alors que notre relance ne
couvrait que l'ouverture des pages. On l'a déplacée au niveau réseau, et j'ai choisi de bloquer les images
produits : il y en a 34 par page, nos propres tests surchargeaient le site. Il a fallu une deuxième correction pour
les redirections après la connexion. Ensuite, 10 passages sur 10, et la CI GitHub est passée au premier push.

Deux erreurs plus petites en chemin : un sélecteur faux sur « Logged in as » (un espace en début de texte, repéré
grâce à la capture d'écran de l'échec), et une fausse piste sur des accents corrompus, qui venaient en fait de curl
sous Windows et pas du site.

## Ce qui reste

Je n'ai pas testé la recherche vide, ni le fait que `mobile_number` n'est jamais renvoyé par l'API. La relance sur
503 pourrait en théorie envoyer deux fois un formulaire. C'est peu probable, mais je le garde en tête. Et comme le
site est public, la CI dépend de sa disponibilité : le passage quotidien sert à faire la différence entre une panne
du site et une vraie régression.

Ce que je retiens : un test qui passe en local ne prouve pas grand-chose sur un site aussi instable. La prochaine
fois, je simulerai la CI dès le premier test.
