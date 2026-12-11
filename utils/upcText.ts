/**
 * upcText.ts
 * ----------
 * Extrae códigos UPC/de barras de texto libre: archivos CSV o TXT, columnas
 * copiadas de Excel o de Supabase Studio, o una lista pegada a mano.
 *
 * Ignora encabezados (UPC, código, barcode...), fechas, horas y basura, y en filas
 * con varias columnas toma solo la primera. No elimina duplicados: para eso usar
 * extractUniqueUpcs.
 */

const HEADER_WORDS = /^(upc|c[oó]digo|barcode|item|producto|sku|id)([\s,;\t]|$)/i;
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;
const TIME_PREFIX = /^\d{2}:\d{2}/;
const TIMEZONE_PREFIX = /^\+\d{2}/;
const MIN_CODE_LENGTH = 3;
const MAX_CODE_LENGTH = 32;

const stripQuotes = (value: string) => value.trim().replace(/^["']|["']$/g, '');
const hasValidLength = (value: string) => value.length >= MIN_CODE_LENGTH && value.length <= MAX_CODE_LENGTH;

/** Devuelve todos los códigos encontrados en el texto, en orden y con posibles repetidos. */
export function extractUpcsFromRawText(text: string): string[] {
  if (!text || !text.trim()) return [];
  const result: string[] = [];

  for (const rawLine of text.split(/[\r\n]+/)) {
    const line = rawLine.trim();
    if (!line || HEADER_WORDS.test(line)) continue;

    // Filas con columnas (tabulación, coma, punto y coma o 2+ espacios): se toma la primera
    const columns = line.split(/[\t,;]|\s{2,}/);
    if (columns.length > 1) {
      const first = stripQuotes(columns[0]);
      if (first && !DATE_PREFIX.test(first) && hasValidLength(first)) {
        result.push(first);
        continue;
      }
    }

    // Una o varias palabras separadas por espacios: se descartan fechas y horas
    for (const token of line.split(/\s+/).map(stripQuotes)) {
      if (!token || DATE_PREFIX.test(token) || TIME_PREFIX.test(token) || TIMEZONE_PREFIX.test(token)) continue;
      if (hasValidLength(token)) result.push(token);
    }
  }

  return result;
}

/** Igual que extractUpcsFromRawText pero sin códigos repetidos. */
export function extractUniqueUpcs(text: string): string[] {
  return Array.from(new Set(extractUpcsFromRawText(text)));
}
