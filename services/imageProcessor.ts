/**
 * imageProcessor.ts
 * -----------------
 * Utilidades de imagen para las fotos de producto:
 *  - PRODUCT_PHOTO_SIZE: lado de la foto final de la tienda (1000x1000 px). Única fuente de verdad.
 *  - downscaleForUpload: reduce la foto de la cámara antes de mandarla a Gemini (menos MB y menos tiempo).
 *  - removeBackgroundPreservingPixels: recorte de fondo local (@imgly). Es el RESPALDO cuando Gemini falla.
 *  - detectProductBounds: encuentra el recuadro que ocupa el producto sobre su fondo (blanco o transparente).
 *  - processAndResizeProductImage: centra y escala el producto a PRODUCT_PHOTO_SIZE sobre fondo blanco.
 * La foto con medidas (measurementOverlay.ts) reutiliza detectProductBounds y PRODUCT_PHOTO_SIZE.
 */

import { removeBackground } from '@imgly/background-removal';

/** Lado en píxeles de la foto final de producto (estándar de la tienda: 1000x1000). */
export const PRODUCT_PHOTO_SIZE = 1000;

/** Lado máximo de la foto que se envía a Gemini: suficiente detalle y cuerpo de ~1 MB. */
const UPLOAD_MAX_SIDE = 2048;
const UPLOAD_JPEG_QUALITY = 0.92;

/** Alfa por debajo del cual un píxel se considera fondo transparente. */
const TRANSPARENT_ALPHA = 30;

/** Carga un data URL en un elemento Image. */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
    img.src = src;
  });
}

/**
 * Reduce la foto de la cámara a un lado máximo de UPLOAD_MAX_SIDE px (JPEG) para enviarla a Gemini.
 * Las cámaras actuales entregan 12+ MP; mandarlos completos solo hace más lenta la subida
 * y puede superar el límite de 4.5 MB del body en Vercel. Si ya es pequeña, se devuelve igual.
 */
export async function downscaleForUpload(base64Data: string, maxSide = UPLOAD_MAX_SIDE): Promise<string> {
  const img = await loadImage(base64Data);
  const longest = Math.max(img.width, img.height);
  if (longest <= maxSide && base64Data.startsWith('data:image/jpeg')) return base64Data;

  const scale = Math.min(1, maxSide / longest);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo preparar la foto para enviarla.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', UPLOAD_JPEG_QUALITY);
}

/** Rectángulo (en píxeles de la imagen) que ocupa el producto. */
export interface ProductBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Detecta el recuadro del producto ignorando el fondo (blanco puro, transparente o del color de las esquinas).
 * Si no encuentra producto, devuelve la imagen completa menos el margen de seguridad.
 */
export function detectProductBounds(ctx: CanvasRenderingContext2D, width: number, height: number): ProductBounds {
  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  let foundProductPixels = false;

  // Sample corner colors (slightly offset from absolute edges to avoid solid borders if any)
  const samples = [
    { x: 5, y: 5 },
    { x: width - 6, y: 5 },
    { x: 5, y: height - 6 },
    { x: width - 6, y: height - 6 }
  ];

  // Las esquinas transparentes (recorte PNG) no cuentan: su RGB es (0,0,0) y haría que
  // los productos negros u oscuros se confundieran con el fondo.
  let sumR = 0, sumG = 0, sumB = 0, count = 0;
  samples.forEach(s => {
    if (s.x >= 0 && s.x < width && s.y >= 0 && s.y < height) {
      const idx = (s.y * width + s.x) * 4;
      if (data[idx + 3] < TRANSPARENT_ALPHA) return;
      sumR += data[idx];
      sumG += data[idx + 1];
      sumB += data[idx + 2];
      count++;
    }
  });

  const bgR = count > 0 ? sumR / count : 255;
  const bgG = count > 0 ? sumG / count : 255;
  const bgB = count > 0 ? sumB / count : 255;

  // Ignore a 15-pixel border around the edges of the image to bypass compression artifacts,
  // vignetting, or thin black borders that might warp the bounding box.
  const borderMargin = Math.min(15, Math.floor(Math.min(width, height) * 0.05));

  for (let y = borderMargin; y < height - borderMargin; y++) {
    for (let x = borderMargin; x < width - borderMargin; x++) {
      const index = (y * width + x) * 4;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const a = data[index + 3];

      // If it's transparent, it's definitely background
      const isTransparent = a < TRANSPARENT_ALPHA;

      // Check distance from estimated corner background color
      const diffFromBg = count > 0 ? Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB) : Infinity;

      // A pixel is background if it's transparent, very close to corner colors, or near pure white
      const isBackground = isTransparent || diffFromBg < 35 || (r >= 244 && g >= 244 && b >= 244);

      if (!isBackground) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundProductPixels = true;
      }
    }
  }

  // If no product pixels found (fallback), use full image (minus margins)
  if (!foundProductPixels) {
    minX = borderMargin;
    maxX = width - 1 - borderMargin;
    minY = borderMargin;
    maxY = height - 1 - borderMargin;
  }

  return { minX, maxX, minY, maxY };
}

/**
 * Recorta el fondo mediante segmentación local (@imgly/background-removal)
 * conservando intactos el 100% de los píxeles originales del producto (cero regeneración borrosa).
 */
export async function removeBackgroundPreservingPixels(
  base64Data: string,
  onProgress?: (stage: string, progress: number) => void
): Promise<string> {
  const inputRes = await fetch(base64Data);
  const inputBlob = await inputRes.blob();

  const resultBlob = await removeBackground(inputBlob, {
    model: 'isnet_fp16',
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      if (onProgress && total > 0) {
        onProgress(key, Math.min(1, current / total));
      }
    },
  });

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen recortada.'));
    reader.readAsDataURL(resultBlob);
  });
}

/**
 * Aplica un realce suave de nitidez (unsharp/sharpen 3x3) sobre los píxeles no blancos
 * para recuperar crispness tras el redimensionado. Los píxeles del borde (con algún vecino
 * blanco) no se tocan: afilarlos dibujaba un halo oscuro alrededor del producto.
 */
function applyGentleSharpen(ctx: CanvasRenderingContext2D, width: number, height: number, amount = 0.22): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const src = new Uint8ClampedArray(imageData.data);
  const dst = imageData.data;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      // No tocar fondo blanco puro
      if (src[idx] >= 250 && src[idx + 1] >= 250 && src[idx + 2] >= 250) continue;

      const top = ((y - 1) * width + x) * 4;
      const bottom = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;
      if ([top, bottom, left, right].some(n => src[n] >= 250 && src[n + 1] >= 250 && src[n + 2] >= 250)) continue;

      for (let c = 0; c < 3; c++) {
        const center = src[idx + c];
        const avgNeighbors = (src[top + c] + src[bottom + c] + src[left + c] + src[right + c]) * 0.25;
        const sharpened = center + (center - avgNeighbors) * amount;
        dst[idx + c] = sharpened < 0 ? 0 : sharpened > 255 ? 255 : Math.round(sharpened);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Utility to process product images for professional e-commerce requirements:
 * 1. Guarantees output is PRODUCT_PHOTO_SIZE x PRODUCT_PHOTO_SIZE (1000x1000) by default.
 * 2. Scans the non-white/transparent product bounds.
 * 3. Scales and centers the product so it covers ~85% of the canvas, capping upscaling at 1.25x.
 * 4. Fills the canvas background with pure absolute white (#FFFFFF).
 */
export async function processAndResizeProductImage(
  base64Data: string,
  targetSize = PRODUCT_PHOTO_SIZE,
  fillPercentage = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = base64Data;

    img.onload = () => {
      try {
        // Step 1: Draw the original image on an offscreen canvas to analyze pixels
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = img.width;
        tempCanvas.height = img.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) {
          throw new Error('No se pudo inicializar la herramienta de análisis de imagen.');
        }

        tempCtx.drawImage(img, 0, 0);
        // Step 2: Detect bounding box of the actual product (ignoring pure white e-commerce background)
        const { minX, maxX, minY, maxY } = detectProductBounds(tempCtx, img.width, img.height);

        const productWidth = maxX - minX + 1;
        const productHeight = maxY - minY + 1;

        // Step 3: Create the final square container canvas
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = targetSize;
        finalCanvas.height = targetSize;
        const finalCtx = finalCanvas.getContext('2d');
        if (!finalCtx) {
          throw new Error('No se pudo inicializar la herramienta de escalado final.');
        }

        // Ensure background is pure white (#FFFFFF)
        finalCtx.fillStyle = '#FFFFFF';
        finalCtx.fillRect(0, 0, targetSize, targetSize);

        // Enable high quality smoothing for Full HD crispness
        finalCtx.imageSmoothingEnabled = true;
        finalCtx.imageSmoothingQuality = 'high';

        // Step 4: Calculate scale factor so the dominant dimension occupies ~85% of targetSize,
        // pero limitando el estiramiento máximo a 1.25x para evitar que fotos pequeñas se vean borrosas.
        const targetProductDimension = targetSize * fillPercentage;
        const maxProductDimension = Math.max(productWidth, productHeight);
        const rawScale = targetProductDimension / maxProductDimension;
        const scale = Math.min(rawScale, 1.25);

        const scaledWidth = productWidth * scale;
        const scaledHeight = productHeight * scale;

        // Calculate centering offsets
        const destX = (targetSize - scaledWidth) / 2;
        const destY = (targetSize - scaledHeight) / 2;

        // Draw cropped, scaled and perfectly centered product onto the final canvas
        finalCtx.drawImage(
          tempCanvas,
          minX,
          minY,
          productWidth,
          productHeight,
          destX,
          destY,
          scaledWidth,
          scaledHeight
        );

        // Realce suave de nitidez tras el reescalado
        applyGentleSharpen(finalCtx, targetSize, targetSize, 0.22);

        // Export high-definition JPG image (96% quality)
        const processedBase64 = finalCanvas.toDataURL('image/jpeg', 0.96);
        resolve(processedBase64);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = (err) => {
      reject(new Error('No se pudo cargar la foto para centrarla y redimensionarla.'));
    };
  });
}
