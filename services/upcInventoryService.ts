/**
 * upcInventoryService.ts
 * ----------------------
 * Inventario de UPCs ya publicados en el sitio web (tabla published_upcs).
 *  - fetchPublishedCount: total de productos publicados (inventario + fotos nuevas).
 *  - uploadUpcBatch: agrega un lote de códigos al inventario. Los operadores no
 *    pueden fotografiar un UPC que esté en el inventario.
 */
import { apiGet, apiPost } from './apiClient';

export interface PublishedCount {
  count: number;
  /** Desglose: códigos del inventario y productos con foto que no estaban en él. */
  breakdown: { inventory: number; photosOnly: number } | null;
}

interface UpcsCountResponse {
  count?: unknown;
  inventory?: unknown;
  photosOnly?: unknown;
}

export async function fetchPublishedCount(): Promise<PublishedCount> {
  const json = await apiGet<UpcsCountResponse>('/api/admin/upcs-count');
  if (typeof json.count !== 'number') throw new Error('Respuesta sin el campo count.');
  const breakdown =
    typeof json.inventory === 'number' && typeof json.photosOnly === 'number'
      ? { inventory: json.inventory, photosOnly: json.photosOnly }
      : null;
  return { count: json.count, breakdown };
}

export function uploadUpcBatch(upcs: string[]): Promise<unknown> {
  return apiPost('/api/admin/upload-upcs', { upcs });
}
