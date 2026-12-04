/**
 * photoSlots.ts
 * -------------
 * Reglas de orden de las fotos de un producto (_1, _2, _3).
 *  - Foto 1: principal (obligatoria).
 *  - Foto 2: secundaria tomada con la cámara (opcional).
 *  - Foto con medidas: opcional y SIEMPRE la última. Si hay Foto 2 queda como _3;
 *    si no hay Foto 2 queda como _2. La numeración nunca deja huecos.
 *
 * Así el guardado, las descargas y el catálogo solo trabajan con _1, _2 y _3.
 */
import type { AppState, Product } from '../types';

/** Fotos del operador en el orden en que se guardan: principal, secundaria y medidas. */
export function getOrderedPhotos(
  state: Pick<AppState, 'productImage' | 'productImage2' | 'measurementImage'>
): string[] {
  return [state.productImage, state.productImage2, state.measurementImage].filter(
    (photo): photo is string => Boolean(photo)
  );
}

/** URLs de las fotos ya guardadas de un producto, sin huecos. */
export function getProductPhotoUrls(product: Pick<Product, 'imageUrl' | 'imageUrl2' | 'imageUrl3'>): string[] {
  return [product.imageUrl, product.imageUrl2, product.imageUrl3].filter((url): url is string => Boolean(url));
}
