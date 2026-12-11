/**
 * download.ts
 * -----------
 * Ayudantes para que el navegador descargue archivos generados en la app
 * (fotos, ZIP, CSV) sin repetir el truco del enlace <a download> en cada lugar.
 */

/** Descarga un Blob con el nombre indicado y libera la URL temporal después. */
export function downloadBlob(blob: Blob, fileName: string, revokeAfterMs = 3000): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => window.URL.revokeObjectURL(url), revokeAfterMs);
}

/** Descarga una URL (o data URL) directamente, sin pasar por fetch. */
export function downloadUrl(url: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
}

/** Trae una URL como bytes (para meterla en un ZIP). Lanza error si la respuesta no es 2xx. */
export async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** Extensión de archivo según la URL de la foto (las fotos se guardan como jpg o png). */
export function imageExtension(url: string): 'png' | 'jpg' {
  return url.toLowerCase().includes('.png') ? 'png' : 'jpg';
}
