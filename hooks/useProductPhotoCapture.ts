/**
 * useProductPhotoCapture.ts
 * -------------------------
 * Paso 2 del flujo: fotos de estudio del producto.
 *
 *  - captureProduct: Gemini crea la foto de estudio (corrige luz y quita manos o
 *    etiquetas de precio). Si falla o tarda demasiado, se recorta el fondo en el
 *    equipo (@imgly) como respaldo. Luego se centra a PRODUCT_PHOTO_SIZE px con
 *    fondo blanco.
 *  - applyDirectPhoto: usa la foto original solo centrada, sin IA (para ir rápido).
 *  - generateMeasurementPhoto: crea la copia de la Foto 1 con flechas de medidas.
 *
 * Retomar la Foto 1 descarta la foto con medidas, porque dependía de ella.
 */
import { geminiService } from '../services/geminiService';
import {
  downscaleForUpload,
  PRODUCT_PHOTO_SIZE,
  processAndResizeProductImage,
  removeBackgroundPreservingPixels,
} from '../services/imageProcessor';
import { drawMeasurementPhoto } from '../services/measurementOverlay';
import { getErrorMessage } from '../utils/errors';
import { AppStep, type PhotoSlot } from '../types';
import type { CaptureFlow } from './useCaptureFlow';

export interface ProductPhotoCapture {
  captureProduct: (image: string) => Promise<void>;
  /** Reprocesa con IA la foto original del hueco activo. */
  retryWithAi: () => Promise<void>;
  applyDirectPhoto: () => Promise<void>;
  generateMeasurementPhoto: (widthCm: number, heightCm: number) => Promise<void>;
}

/** Traduce los errores de Gemini a un mensaje claro para el operador. */
function friendlyStudioError(error: unknown): string {
  let message = getErrorMessage(error, 'Reintenta.');
  try {
    const parsed = JSON.parse(message);
    if (parsed?.error?.message) message = parsed.error.message;
  } catch {
    /* no era JSON */
  }
  if (/503|high demand|alta demanda|UNAVAILABLE/i.test(message)) {
    return 'El estudio de IA tiene alta demanda momentánea de Google. Puedes reintentar o usar la foto directamente.';
  }
  return 'Error en el estudio AI: ' + message;
}

export function useProductPhotoCapture(flow: CaptureFlow): ProductPhotoCapture {
  const { state, setState, setProcessingMessage, photoSlot, rawPhotos, setRawPhoto } = flow;

  /** Guarda la foto final en su hueco; la Foto 1 nueva invalida la foto con medidas. */
  const storePhoto = (slot: PhotoSlot, image: string) => {
    setState(prev => ({
      ...prev,
      productImage: slot === 1 ? image : prev.productImage,
      measurementImage: slot === 1 ? null : prev.measurementImage,
      productImage2: slot === 2 ? image : prev.productImage2,
      step: AppStep.PRODUCT_PHOTO,
      isProcessing: false,
    }));
  };

  /** Intenta la foto de estudio con Gemini; si falla, recorta el fondo localmente. */
  const createCutout = async (image: string, slot: PhotoSlot): Promise<string> => {
    const startedAt = performance.now();
    try {
      const studio = await geminiService.transformToStudioShot(await downscaleForUpload(image));
      console.info(
        `[foto-estudio] Foto ${slot}: ${studio.model} en ${(studio.elapsedMs / 1000).toFixed(1)} s ` +
          `(total con subida ${((performance.now() - startedAt) / 1000).toFixed(1)} s)`,
      );
      return studio.studioImage;
    } catch (aiError) {
      console.warn(`[foto-estudio] Gemini falló en foto ${slot}, usando recorte local:`, aiError);
      setProcessingMessage(`IA NO DISPONIBLE. RECORTANDO FONDO FOTO ${slot} EN EL EQUIPO...`);
      return removeBackgroundPreservingPixels(image, (_stage, pct) => {
        const percent = Math.round(pct * 100);
        if (percent > 0 && percent < 100) {
          setProcessingMessage(`RECORTANDO FONDO FOTO ${slot} EN EL EQUIPO (${percent}%)...`);
        }
      });
    }
  };

  const captureProduct = async (image: string) => {
    const slot = photoSlot;
    setRawPhoto(slot, image);
    setProcessingMessage(`CREANDO FOTO DE ESTUDIO ${slot} CON IA...`);
    setState(prev => ({ ...prev, isProcessing: true, error: null }));

    try {
      const cutout = await createCutout(image, slot);
      setProcessingMessage(
        `CENTRANDO FOTO ${slot} (≥80%) Y AJUSTANDO A ${PRODUCT_PHOTO_SIZE}x${PRODUCT_PHOTO_SIZE} px FONDO BLANCO...`,
      );
      storePhoto(slot, await processAndResizeProductImage(cutout));
    } catch (error) {
      setState(prev => ({ ...prev, error: friendlyStudioError(error), isProcessing: false }));
    }
  };

  const retryWithAi = async () => {
    const raw = rawPhotos[photoSlot];
    if (raw) await captureProduct(raw);
  };

  const applyDirectPhoto = async () => {
    const slot = photoSlot;
    const raw = rawPhotos[slot];
    if (!raw) return;

    setProcessingMessage(`OPTIMIZANDO Y CENTRANDO FOTO ${slot} A ${PRODUCT_PHOTO_SIZE}x${PRODUCT_PHOTO_SIZE} px FONDO BLANCO...`);
    setState(prev => ({ ...prev, isProcessing: true, error: null }));
    try {
      storePhoto(slot, await processAndResizeProductImage(raw));
    } catch {
      storePhoto(slot, raw);
    }
  };

  const generateMeasurementPhoto = async (widthCm: number, heightCm: number) => {
    if (!state.productImage) return;
    try {
      const measurementImage = await drawMeasurementPhoto(state.productImage, widthCm, heightCm);
      setState(prev => ({ ...prev, measurementImage, error: null }));
    } catch (error) {
      setState(prev => ({ ...prev, error: getErrorMessage(error, 'No se pudo crear la foto con medidas.') }));
    }
  };

  return { captureProduct, retryWithAi, applyDirectPhoto, generateMeasurementPhoto };
}
