/**
 * barcodeUtils.ts
 * ----------------
 * 1. Decodificación matemática directa de barras con la API nativa BarcodeDetector
 *    (cuando el navegador la soporta) para evitar errores de lectura OCR.
 * 2. Validación estricta del dígito verificador GS1 (EAN-13, UPC-A, EAN-8, GTIN-14)
 *    para detectar dígitos mal leídos antes de catalogar el producto.
 */

export type BarcodeValidationStatus = 'valid' | 'invalid_check_digit' | 'custom' | 'invalid_empty';

export interface BarcodeValidationResult {
  cleanCode: string;
  status: BarcodeValidationStatus;
  format: string;
  message: string;
}

/**
 * Calcula el dígito verificador estándar GS1 Mod-10 para EAN-8, UPC-A (12),
 * EAN-13 (13) y GTIN-14 (14).
 */
export function isValidGs1CheckDigit(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  if (![8, 12, 13, 14].includes(digits.length)) return false;

  const body = digits.slice(0, -1);
  const expected = Number(digits[digits.length - 1]);

  let sum = 0;
  // Recorremos de derecha a izquierda sobre los dígitos de datos:
  // posiciones impares desde la derecha (índice 0 desde el final) se multiplican por 3.
  for (let i = 0; i < body.length; i++) {
    const d = Number(body[body.length - 1 - i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }

  const computed = (10 - (sum % 10)) % 10;
  return computed === expected;
}

/**
 * Valida un código UPC/EAN/SKU y devuelve el estado de su dígito verificador.
 */
export function validateBarcodeCode(rawCode: string): BarcodeValidationResult {
  const cleanCode = String(rawCode || '').trim().replace(/[^0-9A-Za-z]/g, '').toUpperCase();

  if (!cleanCode || cleanCode.length < 3) {
    return {
      cleanCode,
      status: 'invalid_empty',
      format: 'Incompleto',
      message: 'Ingresa al menos 3 caracteres.'
    };
  }

  const formatMap: Record<number, string> = {
    8: 'EAN-8',
    12: 'UPC-A',
    13: 'EAN-13',
    14: 'GTIN-14'
  };

  if (/^\d+$/.test(cleanCode) && formatMap[cleanCode.length]) {
    const format = formatMap[cleanCode.length];
    if (isValidGs1CheckDigit(cleanCode)) {
      return {
        cleanCode,
        status: 'valid',
        format,
        message: `Dígito verificador válido (${format})`
      };
    }
    return {
      cleanCode,
      status: 'invalid_check_digit',
      format,
      message: `El dígito verificador ${format} no coincide. Revisa algún número mal leído.`
    };
  }

  return {
    cleanCode,
    status: 'custom',
    format: `${cleanCode.length} caracteres`,
    message: `Código interno / otro formato (${cleanCode.length} dígitos). Verifica visualmente.`
  };
}

/**
 * Intenta leer el código de barras directamente desde las barras (sin OCR/IA)
 * usando la API nativa BarcodeDetector del navegador. Devuelve null si no está
 * soportada o si no encuentra ningún código legible.
 */
export async function detectBarcodeNatively(dataUrl: string): Promise<{ code: string; format: string } | null> {
  const Detector = (window as any).BarcodeDetector;
  if (!Detector) return null;

  try {
    const preferredFormats = ['ean_13', 'upc_a', 'ean_8', 'upc_e', 'code_128', 'code_39', 'itf'];
    let supported: string[] = preferredFormats;
    if (typeof Detector.getSupportedFormats === 'function') {
      const available: string[] = await Detector.getSupportedFormats();
      supported = preferredFormats.filter(f => available.includes(f));
      if (supported.length === 0) return null;
    }

    const detector = new Detector({ formats: supported });
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });

    const results = await detector.detect(img);
    if (!Array.isArray(results) || results.length === 0) return null;

    // Priorizar el primer código con dígito verificador válido si hay varios
    for (const item of results) {
      const val = String(item?.rawValue || '').trim().replace(/[^0-9A-Za-z]/g, '');
      if (!val) continue;
      const check = validateBarcodeCode(val);
      if (check.status === 'valid') {
        return { code: check.cleanCode, format: String(item.format || check.format) };
      }
    }

    const firstVal = String(results[0]?.rawValue || '').trim().replace(/[^0-9A-Za-z]/g, '');
    if (!firstVal) return null;
    return { code: firstVal, format: String(results[0]?.format || 'barcode') };
  } catch (err) {
    console.debug('[BarcodeDetector] No se pudo decodificar nativamente:', err);
    return null;
  }
}
