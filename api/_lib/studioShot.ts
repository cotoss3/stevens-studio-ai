/**
 * api/_lib/studioShot.ts
 * ----------------------
 * Genera la "foto de estudio" de un producto con Gemini (fondo blanco, luz pareja,
 * sin manos ni stickers de precio) a partir de la foto tomada por el operador.
 *
 * Es el único lugar donde viven el prompt, los modelos y los tiempos de esta tarea.
 * Lo usan los dos servidores (vía createStudioShotHandler), que antes duplicaban esta lógica:
 *   - server.ts     (Express local / `npm run dev` y `npm start`)
 *   - api/index.ts  (función serverless de Vercel)
 * La carpeta empieza con "_" para que Vercel no la publique como un endpoint propio.
 *
 * Decisiones:
 *   - Solo modelos Flash para que la foto tarde ~30 s como máximo. Por defecto:
 *       1. gemini-3.1-flash-image       (calidad, estable)
 *       2. gemini-3.1-flash-lite-image  (respaldo rápido, solo 1K)
 *     Se puede anteponer otro con la variable GEMINI_STUDIO_MODEL.
 *   - Se pide 1K (1024x1024): el cliente deja la foto final en 1000x1000, así que
 *     pedir 2K solo agrega tiempo. Cambiable con GEMINI_STUDIO_IMAGE_SIZE.
 *   - Presupuesto total de tiempo (STUDIO_TIME_BUDGET_MS, 30 s por defecto): cada
 *     llamada se corta con AbortSignal cuando se acaba, para no chocar con el límite
 *     de 60 s de la función de Vercel.
 *   - Cada intento queda registrado en consola con modelo, duración y tamaño, y el
 *     resultado devuelve esos datos para poder auditar los tiempos.
 *   - El centrado y el tamaño final los hace el cliente (services/imageProcessor.ts),
 *     por eso el prompt no los pide.
 */

import type { GoogleGenAI } from "@google/genai";
import type { RequestHandler } from "express";

/** Prompt de edición. Corto y sin contradicciones: conservar el producto, cambiar solo el entorno. */
export const STUDIO_SHOT_PROMPT = `Edit this photo into a clean e-commerce product photo of the exact same item.

KEEP EXACTLY AS IN THE ORIGINAL: shape, proportions, colors, printed text, manufacturer logos and labels, patterns, fabric texture and stitching. Do not redraw, restyle, sharpen artificially or invent details.

CHANGE ONLY:
- Background: replace everything around the product with flat pure white (#FFFFFF). No gradient, no floor, no shadow.
- Remove hands, fingers, hangers, shelves and any object that is not part of the product.
- Remove store price stickers, barcode stickers and security tags added by the retailer, and fill those spots with the product's surrounding surface. Leave the manufacturer's own packaging text untouched.
- Lighting: soft, even, neutral white studio light. Do not change the product's colors or brightness.

FRAMING: show the whole product, centered, filling most of the square frame, not cropped.
Return only the image, with no text or borders.`;

const DEFAULT_MODELS = ["gemini-3.1-flash-image", "gemini-3.1-flash-lite-image"];
/** Modelos que solo generan a 1K y rechazan otros tamaños. */
const ONLY_1K_MODELS = new Set(["gemini-3.1-flash-lite-image"]);
const DEFAULT_IMAGE_SIZE = "1K";
const DEFAULT_TIME_BUDGET_MS = 30_000;
/** Si queda menos que esto del presupuesto, no vale la pena empezar otro intento. */
const MIN_ATTEMPT_MS = 4_000;
/** Intentos por modelo ante errores transitorios (429/503) antes de pasar al siguiente. */
const ATTEMPTS_PER_MODEL = 2;
const RETRY_DELAY_MS = 1_000;

/** Registro de un intento, para auditar tiempos. */
export interface StudioShotAttempt {
  model: string;
  attempt: number;
  ms: number;
  ok: boolean;
  error?: string;
}

export interface StudioShotResult {
  /** Imagen generada como data URL (respeta el mimeType que devuelve Gemini). */
  image: string;
  model: string;
  elapsedMs: number;
  attempts: StudioShotAttempt[];
}

/** Error con código HTTP sugerido y el detalle de los intentos. */
export class StudioShotError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly attempts: StudioShotAttempt[] = []
  ) {
    super(message);
    this.name = "StudioShotError";
  }
}

interface StudioShotSettings {
  models: string[];
  imageSize: string;
  timeBudgetMs: number;
}

/** Lee la configuración desde variables de entorno, con valores por defecto seguros. */
function readSettings(): StudioShotSettings {
  const override = process.env.GEMINI_STUDIO_MODEL?.trim();
  const models = Array.from(new Set([...(override ? [override] : []), ...DEFAULT_MODELS]));
  const imageSize = process.env.GEMINI_STUDIO_IMAGE_SIZE?.trim() || DEFAULT_IMAGE_SIZE;
  const budget = Number(process.env.STUDIO_TIME_BUDGET_MS);
  const timeBudgetMs = Number.isFinite(budget) && budget > 0 ? budget : DEFAULT_TIME_BUDGET_MS;
  return { models, imageSize, timeBudgetMs };
}

/** Separa un data URL en mimeType y base64 puro. */
function parseDataUrl(input: string): { mimeType: string; data: string } {
  const match = /^data:([^;]+);base64,(.*)$/s.exec(input);
  if (match) return { mimeType: match[1], data: match[2] };
  return { mimeType: "image/jpeg", data: input };
}

/** Extrae un mensaje legible de los errores de la API de Gemini (que a veces vienen como JSON). */
export function readableGeminiError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    /* no era JSON */
  }
  return raw || "Error desconocido de Gemini";
}

function isTransient(error: unknown): boolean {
  const err = error as { status?: number; code?: number; message?: string };
  const status = err?.status ?? err?.code;
  if (status === 429 || status === 502 || status === 503 || status === 504) return true;
  return /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE|high demand|overloaded|temporarily/i.test(err?.message ?? "");
}

function isAbort(error: unknown): boolean {
  const err = error as { name?: string; message?: string };
  return err?.name === "AbortError" || /abort/i.test(err?.message ?? "");
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Una llamada a Gemini con tiempo límite. Devuelve la imagen como data URL. */
async function callModel(
  client: GoogleGenAI,
  model: string,
  imageSize: string,
  input: { mimeType: string; data: string },
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await client.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [{ inlineData: input }, { text: STUDIO_SHOT_PROMPT }],
        },
      ],
      config: {
        abortSignal: controller.signal,
        responseModalities: ["IMAGE"],
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: ONLY_1K_MODELS.has(model) ? "1K" : imageSize,
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((part) => part.inlineData?.data);
    if (!imagePart?.inlineData?.data) {
      const reason = response.candidates?.[0]?.finishReason;
      throw new Error(`La IA no devolvió una imagen${reason ? ` (${reason})` : ""}.`);
    }
    const mimeType = imagePart.inlineData.mimeType || "image/png";
    return `data:${mimeType};base64,${imagePart.inlineData.data}`;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Genera la foto de estudio probando los modelos en orden dentro del presupuesto de tiempo.
 * Lanza StudioShotError si ninguno lo logra.
 */
export async function generateStudioShot(client: GoogleGenAI, base64Image: string): Promise<StudioShotResult> {
  const { models, imageSize, timeBudgetMs } = readSettings();
  const input = parseDataUrl(base64Image);
  const inputKB = Math.round((input.data.length * 3) / 4 / 1024);
  const startedAt = Date.now();
  const attempts: StudioShotAttempt[] = [];
  let lastError: unknown = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      const remaining = timeBudgetMs - (Date.now() - startedAt);
      if (remaining < MIN_ATTEMPT_MS) break;

      const attemptStart = Date.now();
      try {
        const image = await callModel(client, model, imageSize, input, remaining);
        const ms = Date.now() - attemptStart;
        attempts.push({ model, attempt, ms, ok: true });
        const elapsedMs = Date.now() - startedAt;
        console.info(
          `[studio-shot] OK model=${model} attempt=${attempt} ms=${ms} total=${elapsedMs} inputKB=${inputKB} size=${imageSize}`
        );
        return { image, model, elapsedMs, attempts };
      } catch (error) {
        const ms = Date.now() - attemptStart;
        const message = isAbort(error) ? "tiempo agotado" : readableGeminiError(error);
        attempts.push({ model, attempt, ms, ok: false, error: message });
        console.warn(`[studio-shot] FALLO model=${model} attempt=${attempt} ms=${ms} inputKB=${inputKB}: ${message}`);
        lastError = error;
        // Solo se reintenta el mismo modelo ante saturación; cualquier otro error pasa al siguiente.
        if (!isTransient(error)) break;
        await sleep(RETRY_DELAY_MS);
      }
    }
  }

  const elapsedMs = Date.now() - startedAt;
  const outOfTime = elapsedMs >= timeBudgetMs - MIN_ATTEMPT_MS;
  const message = outOfTime
    ? `La IA no terminó la foto en ${Math.round(timeBudgetMs / 1000)} s. Reintenta o usa el recorte local.`
    : readableGeminiError(lastError);
  console.error(`[studio-shot] SIN RESULTADO total=${elapsedMs}ms intentos=${attempts.length}: ${message}`);
  throw new StudioShotError(message, outOfTime ? 504 : isTransient(lastError) ? 503 : 502, attempts);
}

/**
 * Handler Express de POST /api/gemini/transform-studio-shot, compartido por ambos servidores.
 * Body: { base64Image }. Respuesta: { studioImage, model, elapsedMs, attempts }.
 */
export function createStudioShotHandler(getClient: () => GoogleGenAI): RequestHandler {
  return async (req, res) => {
    const { base64Image } = req.body ?? {};
    if (!base64Image || typeof base64Image !== "string") {
      res.status(400).json({ error: "Falta la imagen" });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "GEMINI_API_KEY no está configurada en las variables de entorno." });
      return;
    }

    try {
      const result = await generateStudioShot(getClient(), base64Image);
      res.json({
        studioImage: result.image,
        model: result.model,
        elapsedMs: result.elapsedMs,
        attempts: result.attempts,
      });
    } catch (error) {
      if (error instanceof StudioShotError) {
        res.status(error.status).json({ error: error.message, attempts: error.attempts });
        return;
      }
      console.error("[studio-shot] Error inesperado:", error);
      res.status(500).json({ error: readableGeminiError(error) });
    }
  };
}
