import { test, type APIRequestContext } from '@playwright/test';

/**
 * Corps commun à toutes les réponses de l'API automationexercise.
 * Attention : le code HTTP est toujours 200, le vrai statut est `responseCode`.
 */
export interface ApiBody {
  responseCode: number;
  message?: string;
}

export interface ApiResult<T extends ApiBody> {
  /** Code HTTP réel (quasiment toujours 200 sur ce site). */
  httpStatus: number;
  body: T;
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type Params = Record<string, string | number>;

const RETRY_DELAY_MS = 2_000;

/**
 * Client minimal pour l'API de automationexercise.com. Il gère les particularités du site :
 * - paramètres envoyés en form-urlencoded (un corps JSON est ignoré par le serveur) ;
 * - Content-Type `text/html` alors que le corps est du JSON : on parse le texte nous-mêmes ;
 * - HTTP 503 « heavy load » ponctuels : relance uniquement sur ce code, tracée dans le rapport ;
 * - réponse non JSON (page anti-robot, accès refusé, 503 persistant) : message qui dit si l'échec vient du
 *   site plutôt que d'une régression, et page reçue jointe au rapport.
 */
export class ApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly maxAttempts = 3,
  ) {}

  get<T extends ApiBody>(path: string, params?: Params) {
    return this.send<T>('GET', path, { params });
  }

  post<T extends ApiBody>(path: string, form?: Params) {
    return this.send<T>('POST', path, { form });
  }

  put<T extends ApiBody>(path: string, form?: Params) {
    return this.send<T>('PUT', path, { form });
  }

  delete<T extends ApiBody>(path: string, form?: Params) {
    return this.send<T>('DELETE', path, { form });
  }

  private async send<T extends ApiBody>(
    method: Method,
    path: string,
    options: { params?: Params; form?: Params },
  ): Promise<ApiResult<T>> {
    for (let attempt = 1; ; attempt++) {
      const response = await this.request.fetch(path, { method, ...options });
      const httpStatus = response.status();

      if (httpStatus === 503 && attempt < this.maxAttempts) {
        test.info().annotations.push({
          type: 'retry-503',
          description: `${method} ${path} : site surchargé, tentative ${attempt + 1}/${this.maxAttempts}`,
        });
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
        continue;
      }

      const text = await response.text();
      try {
        return { httpStatus, body: JSON.parse(text) as T };
      } catch {
        // La page complète est jointe au rapport pour pouvoir l'analyser après coup.
        await test.info().attach(`reponse-non-json ${method} ${path}`, {
          body: text,
          contentType: 'text/plain',
        });
        throw new Error(explainNonJsonResponse(`${method} ${path}`, httpStatus, text, attempt));
      }
    }
  }
}

// « one moment, please » : titre de la page anti-robot observée sur les machines de CI GitHub.
// Exportée : le navigateur de test (src/network/site-traffic.ts) reconnaît la même page.
export const CHALLENGE_MARKERS =
  /captcha|challenge|just a moment|one moment, please|verify you are human|are you a robot|cf-chl/i;

/**
 * Construit un message d'erreur qui distingue une indisponibilité du site d'une vraie régression.
 * Exportée pour être testable indépendamment du réseau.
 */
export function explainNonJsonResponse(
  request: string,
  httpStatus: number,
  text: string,
  attempts: number,
): string {
  const notARegression =
    "la requête n'a pas atteint l'API : ce n'est pas une régression fonctionnelle";

  if (httpStatus === 503) {
    return `${request} : site surchargé (HTTP 503) après ${attempts} tentative(s) ; ${notARegression}.`;
  }

  // L'API est publique et sans authentification : un 403 ou un 429 sans JSON signifie que le site refuse
  // l'accès à la machine qui lance les tests (protection anti-robot, limitation de débit), observé en CI.
  if (httpStatus === 403 || httpStatus === 429) {
    const reason = httpStatus === 403 ? 'accès refusé' : 'trop de requêtes';
    return (
      `${request} : ${reason} par le site (HTTP ${httpStatus}), probablement une protection anti-robot ` +
      `ou une limitation de débit visant la machine de test (fréquent en CI) ; ${notARegression}.`
    );
  }

  // Une erreur serveur (5xx hors 503) peut être une vraie régression : message générique dans ce cas.
  if (httpStatus < 500 && /^\s*<(!doctype html|html)/i.test(text)) {
    const title = text.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
    const kind = CHALLENGE_MARKERS.test(text)
      ? 'une page de protection anti-robot'
      : 'probablement une page anti-robot ou de maintenance (fréquent sur les machines de CI)';
    return (
      `${request} : le site a renvoyé une page HTML au lieu de la réponse JSON de l'API ` +
      `(HTTP ${httpStatus}${title ? `, titre « ${title} »` : ''}), ${kind} ; ${notARegression}. ` +
      `Page complète jointe au rapport.`
    );
  }

  return `${request} : réponse non JSON (HTTP ${httpStatus}) : ${text.slice(0, 200)}`;
}
