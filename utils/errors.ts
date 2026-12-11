/**
 * errors.ts
 * ---------
 * Convierte cualquier valor lanzado (Error, texto, respuesta de Supabase) en un
 * mensaje legible, para no usar `catch (err: any)` en toda la app.
 */

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}
