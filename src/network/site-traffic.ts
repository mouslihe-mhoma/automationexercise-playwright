import { test, type BrowserContext } from '@playwright/test';

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2_000;

/**
 * Domaines tiers bloqués :
 * - googlesyndication / doubleclick : publicités et vignettes plein écran qui masquent la page ;
 * - fundingchoicesmessages : modale de consentement RGPD qui bloque toute interaction.
 * Les bloquer évite de dépendre du texte de la modale (variable selon la langue et la région).
 */
const THIRD_PARTY = /googlesyndication\.com|doubleclick\.net|fundingchoicesmessages\.google\.com/;

/** Requêtes dynamiques du site (pages, formulaires, AJAX), hors fichiers statiques. */
const SITE_DYNAMIC = /^https:\/\/automationexercise\.com\/(?!static\/)/;

/**
 * Images produits : ~34 requêtes par page, inutiles aux tests et souvent en 503 quand le site est
 * surchargé. Les bloquer allège la charge que nos tests imposent à un site public partagé.
 */
const PRODUCT_PICTURES = /^https:\/\/automationexercise\.com\/get_product_picture\//;

/**
 * Prépare le trafic réseau du navigateur de test :
 * relance des requêtes du site qui reçoivent un 503 « heavy load » (navigation, envoi de formulaire
 * et appels AJAX comme l'ajout au panier), blocage des images produits et des domaines tiers.
 *
 * Playwright essaie les routes de la dernière enregistrée à la première : les blocages, enregistrés
 * après la relance, sont donc prioritaires.
 */
export async function setUpSiteTraffic(context: BrowserContext): Promise<void> {
  await context.route(SITE_DYNAMIC, async (route) => {
    const { method, url } = { method: route.request().method(), url: route.request().url() };
    for (let attempt = 1; ; attempt++) {
      // Les redirections sont suivies ici, pas par le navigateur : Playwright n'intercepte pas la requête
      // qui suit une redirection, donc un 503 sur la page cible (ex. l'accueil après connexion)
      // ne serait pas relancé. Contrepartie : après une redirection, page.url() reste l'URL d'origine.
      const response = await route.fetch();
      if (response.status() !== 503 || attempt === MAX_ATTEMPTS) {
        await route.fulfill({ response });
        return;
      }
      test.info().annotations.push({
        type: 'retry-503',
        description: `${method} ${url} : site surchargé, tentative ${attempt + 1}/${MAX_ATTEMPTS}`,
      });
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
    }
  });
  await context.route(PRODUCT_PICTURES, (route) => route.abort());
  await context.route(THIRD_PARTY, (route) => route.abort());
}
