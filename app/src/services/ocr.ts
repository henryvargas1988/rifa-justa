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

/**
 * Convierte píxeles RGBA a escala de grises con alto contraste y, si detecta fondo oscuro
 * (luminancia promedio < 128), invierte colores para entregar texto oscuro sobre fondo claro.
 */
export function normalizeOcrPixels(data: Uint8ClampedArray): { inverted: boolean } {
  const pixelCount = Math.floor(data.length / 4);
  if (pixelCount === 0) return { inverted: false };

  let totalLuma = 0;
  for (let i = 0; i < data.length; i += 4) {
    totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const avgLuma = totalLuma / pixelCount;
  const inverted = avgLuma < 128;

  const contrast = inverted ? 1.35 : 1.1;
  for (let i = 0; i < data.length; i += 4) {
    let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (inverted) {
      gray = 255 - gray;
    }
    const contrasted = Math.max(0, Math.min(255, Math.round((gray - 128) * contrast + 128)));
    data[i] = contrasted;
    data[i + 1] = contrasted;
    data[i + 2] = contrasted;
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
      const scale = bitmap.width < 900 ? 2 : 1;
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width * scale;
      canvas.height = bitmap.height * scale;

      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      normalizeOcrPixels(imageData.data);
      ctx.putImageData(imageData, 0, 0);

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
    const result = await worker.recognize(preparedFile);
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

export function extractImageFromDataTransfer(data: DataTransfer | null | undefined): File | null {
  if (!data) return null;

  if (data.items) {
    for (let i = 0; i < data.items.length; i++) {
      const item = data.items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) return file;
      }
    }
  }

  if (data.files) {
    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      if (isImageFile(file)) return file;
    }
  }

  return null;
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
