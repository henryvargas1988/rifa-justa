import { createWorker, PSM } from 'tesseract.js';
import type { OcrTimedEntry } from '../domain/ocrEntries';

export interface OcrProgress {
  status: string;
  progress: number; // 0..100
}

export type OcrProvider = 'gemini' | 'workers-ai' | 'tesseract';

export type OcrOutcome =
  | {
      ok: true;
      text: string;
      entries?: OcrTimedEntry[];
      provider?: OcrProvider;
    }
  | {
      ok: false;
      error: string;
    };

export type OcrEngine = (
  file: File,
  onProgress?: (progress: OcrProgress) => void,
) => Promise<string>;

const STATUS_LABELS: Record<string, string> = {
  'loading tesseract core': 'Cargando motor OCR…',
  'initializing tesseract': 'Inicializando OCR…',
  'loading language traineddata': 'Cargando idioma español…',
  'initializing api': 'Preparando lector…',
  'recognizing text': 'Leyendo nombres de la imagen…',
};

function translateStatus(rawStatus: string): string {
  return STATUS_LABELS[rawStatus] ?? 'Procesando imagen…';
}

/**
 * Normaliza píxeles RGBA a escala de grises con contraste suave y polaridad oscura sobre claro.
 * Conserva el anti-aliasing de fuentes UI para no romper trazos finos (ej. "J", "l").
 */
export function normalizeOcrPixels(
  data: Uint8ClampedArray,
  _width?: number,
  _height?: number,
): { inverted: boolean } {
  const pixelCount = Math.floor(data.length / 4);
  if (pixelCount === 0) return { inverted: false };

  const grays = new Uint8Array(pixelCount);
  let totalLuma = 0;

  for (let p = 0, i = 0; p < pixelCount; p++, i += 4) {
    const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    grays[p] = Math.round(luma);
    totalLuma += luma;
  }

  const avgLuma = totalLuma / pixelCount;
  const inverted = avgLuma < 128;
  const contrast = inverted ? 1.25 : 1.1;

  for (let p = 0, i = 0; p < pixelCount; p++, i += 4) {
    const base = inverted ? 255 - grays[p] : grays[p];
    const val = Math.max(0, Math.min(255, Math.round((base - 128) * contrast + 128)));
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
  }

  return { inverted };
}

async function preprocessImageForOcr(file: File): Promise<File> {
  if (
    typeof document === 'undefined' ||
    typeof createImageBitmap !== 'function'
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    try {
      const rawScale = bitmap.width < 1000 ? Math.min(2.5, 1600 / bitmap.width) : 1;
      const scaledW = Math.min(2400, Math.round(bitmap.width * rawScale));
      const scaledH = Math.round(bitmap.height * (scaledW / bitmap.width));
      const pad = 28;

      const canvas = document.createElement('canvas');
      canvas.width = scaledW + pad * 2;
      canvas.height = scaledH + pad * 2;

      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      // Borde blanco alrededor para evitar que Tesseract recorte letras en los bordes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, pad, pad, scaledW, scaledH);

      const imageData = ctx.getImageData(pad, pad, scaledW, scaledH);
      normalizeOcrPixels(imageData.data, scaledW, scaledH);
      ctx.putImageData(imageData, pad, pad);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!blob) return file;
      return new File([blob], 'ocr-preprocessed.png', { type: 'image/png' });
    } finally {
      bitmap.close();
    }
  } catch {
    return file;
  }
}

export interface OcrLineLike {
  text: string;
  confidence: number;
  words?: Array<{ text: string; confidence: number }>;
}

/**
 * Filtra líneas y palabras con baja confianza de OCR (ruido de avatares o íconos)
 * conservando líneas válidas o haciendo fallback al texto plano si no hay detalle de líneas.
 */
export function extractReliableText(
  plainText: string,
  lines?: readonly OcrLineLike[],
): string {
  if (!lines || lines.length === 0) {
    return plainText;
  }

  const keptLines: string[] = [];
  for (const line of lines) {
    if (line.confidence < 40) continue;
    const text = line.text.trim();
    if (text) {
      keptLines.push(text);
    }
  }

  return keptLines.length > 0 ? keptLines.join('\n') : plainText;
}

async function defaultTesseractEngine(
  file: File,
  onProgress?: (progress: OcrProgress) => void,
): Promise<string> {
  const preparedFile = await preprocessImageForOcr(file);
  const worker = await createWorker('spa', 1, {
    logger: (message) => {
      if (!onProgress) return;
      const pct =
        typeof message.progress === 'number'
          ? Math.max(0, Math.min(100, Math.round(message.progress * 100)))
          : 0;
      onProgress({
        status: translateStatus(message.status),
        progress: pct,
      });
    },
  });

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    });
    const result = await worker.recognize(preparedFile);
    const data = result.data as unknown as {
      text: string;
      lines?: OcrLineLike[];
    };
    return extractReliableText(data.text, data.lines);
  } finally {
    await worker.terminate();
  }
}

export function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) {
    return true;
  }
  return /\.(png|jpe?g|webp|heic|heif|gif|bmp)$/i.test(file.name);
}

export function extractImagesFromDataTransfer(
  data: DataTransfer | null | undefined,
): File[] {
  if (!data) return [];
  const results: File[] = [];

  if (data.files && data.files.length > 0) {
    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      if (isImageFile(file)) results.push(file);
    }
    if (results.length > 0) return results;
  }

  if (data.items) {
    for (let i = 0; i < data.items.length; i++) {
      const item = data.items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) results.push(file);
      }
    }
  }

  return results;
}

export function extractImageFromDataTransfer(data: DataTransfer | null | undefined): File | null {
  return extractImagesFromDataTransfer(data)[0] ?? null;
}

export type ClipboardImageOutcome =
  | { ok: true; file: File }
  | { ok: false; error: string };

export async function readImageFromClipboard(): Promise<ClipboardImageOutcome> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.read !== 'function'
  ) {
    return {
      ok: false,
      error: 'Tu navegador no permite leer imágenes por botón; pega con Cmd+V o Ctrl+V.',
    };
  }

  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imageType = item.types.find((t) => t.startsWith('image/'));
      if (imageType) {
        const blob = await item.getType(imageType);
        const ext = imageType.split('/')[1]?.split(';')[0] || 'png';
        const file = new File([blob], `portapapeles.${ext}`, { type: imageType });
        return { ok: true, file };
      }
    }
    return {
      ok: false,
      error: 'No hay ninguna imagen copiada en el portapapeles.',
    };
  } catch {
    return {
      ok: false,
      error: 'No se pudo acceder al portapapeles. Permite el acceso o pega con Cmd+V / Ctrl+V.',
    };
  }
}

async function compressImageForCloud(
  file: File,
): Promise<{ imageBase64: string; mimeType: string } | null> {
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
    return null;
  }

  try {
    const bitmap = await createImageBitmap(file);
    try {
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, 0, 0, w, h);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const base64 = dataUrl.split(',')[1];
      if (!base64) return null;
      return { imageBase64: base64, mimeType: 'image/jpeg' };
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

async function tryCloudVisionOcr(
  file: File,
  onProgress?: (progress: OcrProgress) => void,
): Promise<{ text: string; entries?: OcrTimedEntry[]; provider: OcrProvider } | null> {
  if (typeof fetch !== 'function') return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

  const compressed = await compressImageForCloud(file);
  if (!compressed) return null;

  onProgress?.({ status: 'Analizando imagen con IA…', progress: 40 });

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('/api/ocr-names', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(compressed),
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const payload = (await res.json()) as {
      ok?: boolean;
      text?: string;
      entries?: OcrTimedEntry[];
      provider?: OcrProvider;
    };
    if (!payload.ok || !payload.text?.trim()) return null;

    return {
      text: payload.text.trim(),
      entries: Array.isArray(payload.entries) ? payload.entries : undefined,
      provider: payload.provider === 'workers-ai' ? 'workers-ai' : 'gemini',
    };
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Extrae texto de una imagen usando cascada híbrida:
 * 1) Gemini 2.5 Flash (/api/ocr-names) -> 2) Workers AI -> 3) Tesseract.js local.
 */
export async function extractTextFromImage(
  file: File,
  onProgress?: (progress: OcrProgress) => void,
  engine?: OcrEngine,
): Promise<OcrOutcome> {
  if (!file || !isImageFile(file)) {
    return {
      ok: false,
      error: 'Selecciona un archivo de imagen válido (PNG, JPG o WEBP).',
    };
  }

  const injectedEngine =
    typeof window !== 'undefined'
      ? (window as unknown as { __RIFA_JUSTA_OCR_ENGINE__?: OcrEngine })
          .__RIFA_JUSTA_OCR_ENGINE__
      : undefined;

  try {
    onProgress?.({ status: 'Iniciando lectura de imagen…', progress: 0 });

    if (!engine && !injectedEngine) {
      const cloudResult = await tryCloudVisionOcr(file, onProgress);
      if (cloudResult) {
        onProgress?.({ status: 'Lectura completada', progress: 100 });
        return {
          ok: true,
          text: cloudResult.text,
          entries: cloudResult.entries,
          provider: cloudResult.provider,
        };
      }
    }

    const activeEngine: OcrEngine = engine ?? injectedEngine ?? defaultTesseractEngine;
    const rawText = await activeEngine(file, onProgress);
    const cleaned = rawText.trim();
    if (!cleaned) {
      return {
        ok: false,
        error: 'No se detectó texto legible en la imagen. Intenta con una captura más nítida.',
      };
    }
    onProgress?.({ status: 'Lectura completada', progress: 100 });
    return { ok: true, text: cleaned, provider: 'tesseract' };
  } catch {
    return {
      ok: false,
      error: 'No se pudo procesar la imagen localmente. Intenta con otra imagen o pega el texto.',
    };
  }
}
