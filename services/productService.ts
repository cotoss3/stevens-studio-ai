/**
 * productService.ts
 * -----------------
 * Operaciones sobre productos del catálogo:
 *  - isUpcRegistered: consulta si un UPC ya está publicado o fotografiado.
 *  - saveProduct: sube las fotos a Supabase Storage y registra el producto en la
 *    tabla `products` (con respaldo si faltan columnas de migraciones nuevas).
 *  - fetchProductsPage / fetchAllProducts: catálogo paginado del panel admin.
 *  - deleteProducts: borrado masivo desde el catálogo.
 *
 * Convención de archivos en Storage: UPC_N_timestamp.jpg (N = 1, 2, 3; el
 * timestamp evita caché vieja). La foto con medidas siempre es la última
 * (ver services/photoSlots.ts).
 */
import { supabase } from './supabase';
import { apiGet, apiPost, requestJson } from './apiClient';
import { dataUrlToFile } from '../utils/dataUrl';
import { CATALOG_FETCH_BATCH_SIZE, MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH, PRODUCT_PHOTOS_BUCKET } from '../constants';
import type { Product, ProductsPage, User } from '../types';

// ── Validación de UPC ─────────────────────────────────────────────────────────

/**
 * true si el UPC ya existe en `products` o en `published_upcs`.
 * Si el servidor falla al consultar responde { exists: false }: se deja pasar
 * para no bloquear al operador (mismo criterio que el backend).
 */
export async function isUpcRegistered(upc: string, signal?: AbortSignal): Promise<boolean> {
  const { data } = await requestJson<{ exists?: boolean }>(`/api/products/validate/${encodeURIComponent(upc)}`, { signal });
  return Boolean(data.exists);
}

// ── Guardado ──────────────────────────────────────────────────────────────────

export interface ProductDraft {
  upc: string;
  /** Fotos en orden de guardado (_1, _2, _3); la primera es obligatoria. */
  photos: string[];
  title: string | null;
  description: string | null;
  transcription: string | null;
}

interface UploadedPhoto {
  publicUrl: string;
  filePath: string;
}

async function uploadPhoto(dataUrl: string, upc: string, photoNumber: number, timestamp: number): Promise<UploadedPhoto> {
  const file = dataUrlToFile(dataUrl, `${upc}_${photoNumber}.jpg`);
  const filePath = `${upc}_${photoNumber}_${timestamp}.jpg`;
  const { error } = await supabase.storage
    .from(PRODUCT_PHOTOS_BUCKET)
    .upload(filePath, file, { cacheControl: '3600', upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from(PRODUCT_PHOTOS_BUCKET).getPublicUrl(filePath);
  return { publicUrl: data.publicUrl, filePath };
}

type ProductRow = Record<string, string | null>;

/** Columnas que se agregaron con migraciones posteriores, de la más nueva a la más vieja. */
const OPTIONAL_COLUMN_GROUPS: Array<{ columns: string[]; migration: string; pattern: RegExp }> = [
  { columns: ['image_url_3', 'file_path_3'], migration: 'migracion_tercera_foto.sql', pattern: /image_url_3|file_path_3/i },
  { columns: ['image_url_2', 'file_path_2'], migration: 'migracion_segunda_foto.sql', pattern: /image_url_2|file_path_2/i },
  {
    columns: ['title', 'description', 'transcription'],
    migration: 'migracion_audio_y_detalles.sql',
    pattern: /title|description|transcription/i,
  },
];

/**
 * Inserta la fila. Si la base aún no tiene alguna columna opcional, la quita y
 * reintenta, para que el producto se guarde igual (avisando en consola qué
 * migración falta).
 */
async function insertProductRow(row: ProductRow): Promise<void> {
  const payload = { ...row };
  const pending = [...OPTIONAL_COLUMN_GROUPS];

  for (;;) {
    const { error } = await supabase.from('products').insert(payload);
    if (!error) return;

    const message = error.message || '';
    const index = pending.findIndex(group => group.pattern.test(message));
    const group = index >= 0 ? pending[index] : error.code === '42703' ? pending[0] : undefined;
    if (!group) throw error;

    console.warn(`[saveProduct] Faltan columnas (${group.migration}). Guardando sin: ${group.columns.join(', ')}.`);
    group.columns.forEach(column => delete payload[column]);
    pending.splice(pending.indexOf(group), 1);
  }
}

/**
 * Sube las fotos y registra el producto. Si una foto adicional falla al subir,
 * se guarda el producto sin ella (la principal sí es obligatoria).
 */
export async function saveProduct(
  draft: ProductDraft,
  user: User | null,
  onProgress: (message: string) => void = () => {},
): Promise<void> {
  const [mainPhoto, ...extraPhotos] = draft.photos;
  if (!mainPhoto) throw new Error('Falta la Foto 1 del producto.');
  const timestamp = Date.now();

  onProgress('GUARDANDO FOTO DEL PRODUCTO...');
  const main = await uploadPhoto(mainPhoto, draft.upc, 1, timestamp);

  const extras: Array<UploadedPhoto | null> = [];
  for (let i = 0; i < extraPhotos.length; i++) {
    const photoNumber = i + 2;
    onProgress(`GUARDANDO FOTO ${photoNumber} DEL PRODUCTO (_${photoNumber}.jpg)...`);
    try {
      extras.push(await uploadPhoto(extraPhotos[i], draft.upc, photoNumber, timestamp));
    } catch (error) {
      console.warn(`[saveProduct] Error al subir foto ${photoNumber}:`, error);
      extras.push(null);
    }
  }
  const [photo2, photo3] = extras;

  onProgress('REGISTRANDO PRODUCTO Y FICHA EN EL SISTEMA...');
  await insertProductRow({
    upc: draft.upc,
    image_url: main.publicUrl,
    file_path: main.filePath,
    image_url_2: photo2?.publicUrl ?? null,
    file_path_2: photo2?.filePath ?? null,
    image_url_3: photo3?.publicUrl ?? null,
    file_path_3: photo3?.filePath ?? null,
    user_id: user?.id || null,
    user_name: user?.name || 'Usuario',
    title: draft.title ? draft.title.trim().slice(0, MAX_TITLE_LENGTH) : null,
    description: draft.description ? draft.description.trim().slice(0, MAX_DESCRIPTION_LENGTH) : null,
    transcription: draft.transcription || null,
  });
}

// ── Catálogo (panel admin) ────────────────────────────────────────────────────

export interface DateFilter {
  startDate: string;
  endDate: string;
}

export function fetchProductsPage(page: number, pageSize: number, filter: DateFilter): Promise<ProductsPage> {
  return apiGet<ProductsPage>('/api/admin/products', {
    page,
    pageSize,
    startDate: filter.startDate,
    endDate: filter.endDate,
  });
}

/** Trae todo el catálogo filtrado por bloques (sin el tope de 1000 filas de Supabase). */
export async function fetchAllProducts(
  filter: DateFilter,
  onProgress?: (loaded: number, total: number) => void,
): Promise<Product[]> {
  const all: Product[] = [];
  for (let page = 1; ; page++) {
    const result = await fetchProductsPage(page, CATALOG_FETCH_BATCH_SIZE, filter);
    const items = result.items || [];
    all.push(...items);
    onProgress?.(all.length, result.total);
    if (all.length >= result.total || items.length < CATALOG_FETCH_BATCH_SIZE) return all;
  }
}

/** Borra productos y sus fotos; los UPC quedan en el inventario para que no se repitan. */
export function deleteProducts(products: Array<Pick<Product, '$id' | 'fileId'>>): Promise<unknown> {
  return apiPost('/api/admin/delete-products-mass', {
    items: products.map(p => ({ docId: p.$id, fileId: p.fileId })),
  });
}
