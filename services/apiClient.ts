/**
 * apiClient.ts
 * ------------
 * Único punto de llamada a la API propia (/api/*, servida por server.ts en local
 * y por api/index.ts en Vercel). Centraliza:
 *  - parseo de JSON y detección de respuestas que no son JSON (p. ej. cuando el
 *    servidor no tiene la ruta y devuelve el index.html de la SPA);
 *  - errores: si la respuesta no es 2xx o trae { error }, lanza un Error con ese mensaje.
 *
 * Los servicios de dominio (productService, adminUsersService, ...) usan estas
 * funciones; los componentes nunca llaman a fetch('/api/...') directamente.
 */

export interface RawApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
}

/** Hace la petición y devuelve el JSON sin interpretar errores de negocio. */
export async function requestJson<T>(path: string, init?: RequestInit): Promise<RawApiResponse<T>> {
  const response = await fetch(path, init);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`El endpoint ${path.split('?')[0]} no respondió JSON. Reinicia el servidor (npm run dev).`);
  }
  const data = (await response.json()) as T;
  return { ok: response.ok, status: response.status, data };
}

function assertSuccess<T>(path: string, { ok, status, data }: RawApiResponse<T>): T {
  const errorMessage = (data as { error?: unknown } | null)?.error;
  if (typeof errorMessage === 'string' && errorMessage) throw new Error(errorMessage);
  if (!ok) throw new Error(`Error HTTP ${status} en ${path.split('?')[0]}`);
  return data;
}

/** GET con parámetros de consulta opcionales (se omiten los vacíos). */
export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | undefined | null>,
  signal?: AbortSignal,
): Promise<T> {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.append(key, String(value));
  });
  const url = query.toString() ? `${path}?${query}` : path;
  return assertSuccess(url, await requestJson<T>(url, { signal }));
}

/** POST con cuerpo JSON. */
export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return assertSuccess(
    path,
    await requestJson<T>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}
