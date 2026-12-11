/**
 * measurementOverlay.ts
 * ---------------------
 * Genera la "foto con medidas" a partir de la Foto 1 ya procesada.
 *
 * Es una copia de la Foto 1 sobre fondo blanco puro (1000x1000 px) con dos flechas
 * de cota dibujadas en canvas, sin IA, para que las medidas salgan exactas:
 *   - ANCHO: flecha horizontal debajo del producto, con una pequeña separación.
 *   - ALTO:  flecha vertical al costado derecho del producto, con la misma separación.
 *
 * Las flechas nunca deben caer encima del producto:
 *   1. El recuadro detectado se agranda con un margen de seguridad (partes casi blancas
 *      del producto podrían no detectarse).
 *   2. Antes de dibujar, se comprueba que las franjas de las flechas sigan en blanco puro;
 *      si no, se separan más del producto.
 *
 * La detección del recuadro del producto se comparte con imageProcessor.ts.
 * El orden de la foto dentro del producto (_2 o _3) lo define photoSlots.ts.
 */
import { detectProductBounds, PRODUCT_PHOTO_SIZE } from './imageProcessor';

const CANVAS_SIZE = PRODUCT_PHOTO_SIZE;
const OUTER_MARGIN = 60; // aire entre el conjunto y el borde de la foto
const SAFETY_PAD = 14; // px extra alrededor del recuadro detectado del producto
const ARROW_GAP = 36; // separación mínima entre el producto y su flecha
const GAP_STEP = 12; // cuánto se aleja la flecha cada vez que toca el producto
const MAX_EXTRA_GAP = 72; // tope de separación extra
const LABEL_ZONE = 84; // espacio reservado para el texto de la medida
const ARROW_LENGTH = 20;
const ARROW_HALF_WIDTH = 8;
const LINE_WIDTH = 3;
const CLEAR_THRESHOLD = 235; // un píxel por debajo de este valor ya no es fondo
const LINE_COLOR = '#1a1a1a';
const LABEL_COLOR = '#333333';
const LABEL_FONT = '600 36px Arial, Helvetica, sans-serif';
const LABEL_OFFSET = 46; // distancia de la flecha al centro del texto

interface Layout {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  gap: number;
  left: number;
  top: number;
  drawnWidth: number;
  drawnHeight: number;
  /** Margen de seguridad (ya escalado) a cada lado: las puntas de las flechas tocan el producto real, no el margen. */
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
}

/** Formatea una medida en centímetros: 22 -> "22 cm", 22.5 -> "22.5 cm". */
export function formatCm(value: number): string {
  return `${Number(value.toFixed(1))} cm`;
}

/** Dibuja la punta de una flecha; (dirX, dirY) es el vector unitario que apunta hacia afuera de la línea. */
function drawArrowTip(ctx: CanvasRenderingContext2D, tipX: number, tipY: number, dirX: number, dirY: number): void {
  const baseX = tipX - dirX * ARROW_LENGTH;
  const baseY = tipY - dirY * ARROW_LENGTH;
  const perpX = -dirY;
  const perpY = dirX;

  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(baseX + perpX * ARROW_HALF_WIDTH, baseY + perpY * ARROW_HALF_WIDTH);
  ctx.lineTo(baseX - perpX * ARROW_HALF_WIDTH, baseY - perpY * ARROW_HALF_WIDTH);
  ctx.closePath();
  ctx.fill();
}

/** Dibuja una línea de cota con punta de flecha en ambos extremos. */
function drawDimensionLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length === 0) return;
  const dirX = (x2 - x1) / length;
  const dirY = (y2 - y1) / length;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  drawArrowTip(ctx, x2, y2, dirX, dirY);
  drawArrowTip(ctx, x1, y1, -dirX, -dirY);
}

/** true si todo el rectángulo es fondo blanco (no hay producto debajo de la flecha). */
function isStripClear(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): boolean {
  const startX = Math.max(0, Math.floor(x));
  const startY = Math.max(0, Math.floor(y));
  const endX = Math.min(CANVAS_SIZE, Math.ceil(x + width));
  const endY = Math.min(CANVAS_SIZE, Math.ceil(y + height));
  if (endX <= startX || endY <= startY) return true;

  const data = ctx.getImageData(startX, startY, endX - startX, endY - startY).data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < CLEAR_THRESHOLD || data[i + 1] < CLEAR_THRESHOLD || data[i + 2] < CLEAR_THRESHOLD) return false;
  }
  return true;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la Foto 1 para dibujar las medidas.'));
    img.src = source;
  });
}

/**
 * Devuelve (base64 JPG 1000x1000) una copia de `photoBase64` con las flechas de ancho y alto.
 * @param photoBase64 Foto 1 ya procesada (fondo blanco).
 * @param widthCm Ancho del producto en centímetros.
 * @param heightCm Alto del producto en centímetros.
 */
export async function drawMeasurementPhoto(photoBase64: string, widthCm: number, heightCm: number): Promise<string> {
  const img = await loadImage(photoBase64);

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = img.width;
  sourceCanvas.height = img.height;
  const sourceCtx = sourceCanvas.getContext('2d');
  if (!sourceCtx) throw new Error('No se pudo inicializar la herramienta de dibujo.');
  sourceCtx.drawImage(img, 0, 0);

  // Recuadro del producto con margen de seguridad, limitado a la imagen.
  const bounds = detectProductBounds(sourceCtx, img.width, img.height);
  const minX = Math.max(0, bounds.minX - SAFETY_PAD);
  const minY = Math.max(0, bounds.minY - SAFETY_PAD);
  const maxX = Math.min(img.width - 1, bounds.maxX + SAFETY_PAD);
  const maxY = Math.min(img.height - 1, bounds.maxY + SAFETY_PAD);
  const productWidth = maxX - minX + 1;
  const productHeight = maxY - minY + 1;

  /** Coloca el producto con el hueco `gap` hasta las flechas y deja el conjunto centrado. */
  const renderProduct = (gap: number): Layout => {
    const available = CANVAS_SIZE - (OUTER_MARGIN * 2 + gap + LABEL_ZONE);
    const scale = Math.min(available / productWidth, available / productHeight);
    const drawnWidth = productWidth * scale;
    const drawnHeight = productHeight * scale;
    const left = (CANVAS_SIZE - (drawnWidth + gap + LABEL_ZONE)) / 2;
    const top = (CANVAS_SIZE - (drawnHeight + gap + LABEL_ZONE)) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo inicializar la herramienta de dibujo.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, minX, minY, productWidth, productHeight, left, top, drawnWidth, drawnHeight);

    return {
      canvas,
      ctx,
      gap,
      left,
      top,
      drawnWidth,
      drawnHeight,
      padLeft: (bounds.minX - minX) * scale,
      padRight: (maxX - bounds.maxX) * scale,
      padTop: (bounds.minY - minY) * scale,
      padBottom: (maxY - bounds.maxY) * scale
    };
  };

  /** Las franjas por donde pasarán las flechas deben estar en blanco puro. */
  const arrowsFitOutsideProduct = ({ ctx, gap, left, top, drawnWidth, drawnHeight }: Layout): boolean => {
    const reach = ARROW_LENGTH / 2;
    const widthStripClear = isStripClear(ctx, left, top + drawnHeight + gap - reach, drawnWidth, reach * 2);
    const heightStripClear = isStripClear(ctx, left + drawnWidth + gap - reach, top, reach * 2, drawnHeight);
    return widthStripClear && heightStripClear;
  };

  // Si una flecha tocaría el producto, se aleja un poco más hasta que quede libre.
  let layout = renderProduct(ARROW_GAP);
  for (let extra = GAP_STEP; extra <= MAX_EXTRA_GAP && !arrowsFitOutsideProduct(layout); extra += GAP_STEP) {
    layout = renderProduct(ARROW_GAP + extra);
  }

  const { canvas, ctx, gap, left, top, drawnWidth, drawnHeight, padLeft, padRight, padTop, padBottom } = layout;

  ctx.strokeStyle = LINE_COLOR;
  ctx.fillStyle = LINE_COLOR;
  ctx.lineWidth = LINE_WIDTH;

  // Ancho: horizontal, debajo del producto.
  const widthLineY = top + drawnHeight + gap;
  drawDimensionLine(ctx, left + padLeft, widthLineY, left + drawnWidth - padRight, widthLineY);

  // Alto: vertical, a la derecha del producto.
  const heightLineX = left + drawnWidth + gap;
  drawDimensionLine(ctx, heightLineX, top + padTop, heightLineX, top + drawnHeight - padBottom);

  ctx.fillStyle = LABEL_COLOR;
  ctx.font = LABEL_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillText(formatCm(widthCm), left + padLeft + (drawnWidth - padLeft - padRight) / 2, widthLineY + LABEL_OFFSET);

  ctx.save();
  ctx.translate(heightLineX + LABEL_OFFSET, top + padTop + (drawnHeight - padTop - padBottom) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(formatCm(heightCm), 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.98);
}
