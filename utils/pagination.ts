/**
 * pagination.ts
 * -------------
 * Calcula qué números de página mostrar en un paginador compacto.
 * Con 7 páginas o menos se muestran todas; con más, se muestran la primera,
 * la última y las cercanas a la actual, con "..." en los saltos.
 *
 * Ejemplo: getPageNumbers(6, 20) → [1, '...', 5, 6, 7, '...', 20]
 */

export type PageItem = number | '...';

export function getPageNumbers(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, '...', total];
  }
  if (current >= total - 3) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
}
