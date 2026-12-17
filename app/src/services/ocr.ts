import { createWorker } from 'tesseract.js';

export interface OcrProgress {
  status: string;
  progress: number; // 0..100
}

export type OcrOutcome =
  | {
      ok: true;
      text: string;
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

async function defaultTesseractEngine(
  file: File,
  onProgress?: (progress: OcrProgress) => void,
): Promise<string> {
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
    const result = await worker.recognize(file);
    return result.data.text;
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

/**
 * Extrae texto de una imagen de forma local en el navegador usando Tesseract.js.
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
  const activeEngine: OcrEngine = engine ?? injectedEngine ?? defaultTesseractEngine;

  try {
    onProgress?.({ status: 'Iniciando OCR local…', progress: 0 });
    const rawText = await activeEngine(file, onProgress);
    const cleaned = rawText.trim();
    if (!cleaned) {
      return {
        ok: false,
        error: 'No se detectó texto legible en la imagen. Intenta con una captura más nítida.',
      };
    }
    onProgress?.({ status: 'Lectura completada', progress: 100 });
    return { ok: true, text: cleaned };
  } catch {
    return {
      ok: false,
      error: 'No se pudo procesar la imagen localmente. Intenta con otra imagen o pega el texto.',
    };
  }
}
