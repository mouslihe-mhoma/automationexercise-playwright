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
 * - HTTP 503 « heavy load » ponctuels : relance uniquement sur ce code, tracée dans le rapport.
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
        throw new Error(
          `${method} ${path} : réponse non JSON (HTTP ${httpStatus}) : ${text.slice(0, 200)}`,
        );
      }
    }
  }
}
