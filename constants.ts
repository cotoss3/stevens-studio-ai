/**
 * constants.ts
 * ------------
 * Valores fijos de la app que se usan en más de un archivo: versión visible,
 * bucket de Supabase, tamaños de página y límites de la ficha del producto.
 * Cambiar un valor aquí lo cambia en toda la interfaz.
 */

/** Versión que se muestra en el encabezado y en Configuración. */
export const APP_VERSION = '1.9.1';

/** Bucket de Supabase Storage donde se guardan las fotos de producto. */
export const PRODUCT_PHOTOS_BUCKET = 'product-photos';

/** Clave de localStorage donde se recuerda la sesión del usuario. */
export const SESSION_STORAGE_KEY = 'cataloger_user';

/** Fotos por página en el catálogo del panel admin. */
export const CATALOG_PAGE_SIZE = 20;

/** Tamaño de cada bloque al traer el catálogo completo (descargas y "seleccionar todo"). */
export const CATALOG_FETCH_BATCH_SIZE = 500;

/** Códigos por lote en la carga masiva de UPCs al inventario. */
export const UPC_UPLOAD_BATCH_SIZE = 2500;

/** Tiempo máximo de lectura del código de barras antes de ofrecer la captura manual. */
export const UPC_SCAN_TIMEOUT_MS = 12000;

/** Límites de la ficha del producto al guardar. */
export const MAX_TITLE_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 500;

/** Formato numérico local (Panamá) para totales y contadores. */
export const NUMBER_LOCALE = 'es-PA';
