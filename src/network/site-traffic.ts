import { test, type APIResponse, type BrowserContext } from '@playwright/test';
import { CHALLENGE_MARKERS } from '../api/client';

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
    const method = route.request().method();
    const url = route.request().url();
    for (let attempt = 1; ; attempt++) {
      let response;
      try {
        // Les redirections sont suivies ici, pas par le navigateur : Playwright n'intercepte pas la requête
        // qui suit une redirection, donc un 503 sur la page cible (ex. l'accueil après connexion)
        // ne serait pas relancé. Contrepartie : après une redirection, page.url() reste l'URL d'origine.
        response = await route.fetch();
      } catch (error) {
        // Erreur réseau (connexion coupée, délai dépassé) : on la rend au navigateur comme sans interception.
        // Sinon la requête resterait en suspens et le test échouerait au bout de son délai, sans explication.
        annotate('erreur-reseau', `${method} ${url} : ${String(error)}`);
        await route.abort('failed').catch(() => {}); // page déjà fermée : rien à annuler
        return;
      }

      if (response.status() !== 503) {
        await annotateChallengePage(response, `${method} ${url}`);
        await route.fulfill({ response });
        return;
      }
      if (attempt === MAX_ATTEMPTS) {
        // Le test va échouer plus loin (élément introuvable…) : le rapport doit dire que la cause est le site.
        annotate(
          'site-indisponible',
          `${method} ${url} : toujours en 503 après ${MAX_ATTEMPTS} tentatives ; ` +
            "l'échec qui suit vient du site, pas d'une régression",
        );
        await route.fulfill({ response });
        return;
      }
      annotate(
        'retry-503',
        `${method} ${url} : site surchargé, tentative ${attempt + 1}/${MAX_ATTEMPTS}`,
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
    }
  });
  await context.route(PRODUCT_PICTURES, (route) => route.abort());
  await context.route(THIRD_PARTY, (route) => route.abort());
}

/**
 * La page anti-robot (« One moment, please... », vue en CI) arrive avec un HTTP 200 : rien ne la distingue
 * d'une page normale, et le test échoue au bout de son délai sans explication. On la reconnaît à son titre
 * (les pages du site s'intitulent « Automation Exercise… ») et on le signale dans le rapport, sans la contourner.
 */
async function annotateChallengePage(response: APIResponse, request: string): Promise<void> {
  if (!response.headers()['content-type']?.includes('text/html')) return;
  const title = (await response.text()).match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
  if (title && CHALLENGE_MARKERS.test(title)) {
    annotate(
      'site-indisponible',
      `${request} : page anti-robot reçue à la place de la page du site (titre « ${title} ») ; ` +
        "l'échec qui suit vient du site, pas d'une régression",
    );
  }
}

/** Ajoute une annotation au rapport du test en cours (ignorée si aucun test n'est en cours, ex. teardown). */
function annotate(type: string, description: string): void {
  try {
    test.info().annotations.push({ type, description });
  } catch {
    // Hors d'un test : pas de rapport où écrire.
  }
}
