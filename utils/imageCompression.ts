/**
 * imageCompression.ts
 * -------------------
 * Reduce una imagen base64 (data URL) a un lado máximo y la recomprime en JPEG.
 * Se usa antes de enviar la foto del código de barras a la IA para subir menos datos.
 * Si algo falla, devuelve la imagen original para no bloquear al operador.
 */

export function compressImage(dataUrl: string, maxDim = 800, quality = 0.82): Promise<string> {
  return new Promise(resolve => {
    try {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    } catch {
      resolve(dataUrl);
    }
  });
}
