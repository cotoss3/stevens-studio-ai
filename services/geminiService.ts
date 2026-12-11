/**
 * geminiService.ts
 * ----------------
 * Cliente del navegador para los endpoints /api/gemini/* del servidor.
 * La llave de Gemini nunca llega al navegador: todo pasa por server.ts / api/index.ts.
 */

/** Respuesta de /api/gemini/transform-studio-shot. */
export interface StudioShotResponse {
  studioImage: string;
  model: string;
  elapsedMs: number;
}

export class GeminiService {
  /**
   * Proxies UPC extraction to the secure server backend.
   */
  async extractUPC(
    base64Image: string,
    _onRetry?: (attempt: number, delayMs: number) => void,
    signal?: AbortSignal
  ): Promise<string> {
    const response = await fetch('/api/gemini/extract-upc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ base64Image }),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Error del servidor (${response.status})`);
    }

    const data = await response.json();
    return data.upc;
  }

  /**
   * Pide al servidor la foto de estudio (ver api/_lib/studioShot.ts).
   * Devuelve la imagen y los datos de auditoría: modelo usado y milisegundos que tardó.
   */
  async transformToStudioShot(base64Image: string, signal?: AbortSignal): Promise<StudioShotResponse> {
    const response = await fetch('/api/gemini/transform-studio-shot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ base64Image }),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Error del servidor (${response.status})`);
    }

    return await response.json();
  }

  /**
   * Proxies audio transcription and product detail extraction (title & description) to Gemini,
   * combining voice audio, product photo and UPC to validate and generate accurate catalog details.
   */
  async processAudio(
    base64Audio: string,
    mimeType: string = 'audio/webm',
    base64Image?: string | null,
    upcCode?: string | null,
    signal?: AbortSignal
  ): Promise<{ transcription: string; title: string; description: string }> {
    const response = await fetch('/api/gemini/process-audio', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ base64Audio, mimeType, base64Image, upcCode }),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      let msg = errorData.error || `Error del servidor (${response.status})`;
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.error?.message) msg = parsed.error.message;
      } catch {}
      throw new Error(msg);
    }

    return await response.json();
  }

  /**
   * Regenerates a single field ('title' or 'description') with Gemini AI.
   */
  async regenerateField(params: {
    field: 'title' | 'description';
    transcription?: string;
    currentTitle?: string;
    currentDescription?: string;
    base64Image?: string | null;
    upcCode?: string | null;
  }): Promise<{ title?: string; description?: string }> {
    const response = await fetch('/api/gemini/regenerate-field', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Error al regenerar (${response.status})`);
    }

    return await response.json();
  }
}

export const geminiService = new GeminiService();
