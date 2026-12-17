import { describe, expect, it, vi } from 'vitest';
import {
  extractImageFromDataTransfer,
  extractReliableText,
  extractTextFromImage,
  normalizeOcrPixels,
  readImageFromClipboard,
  type OcrProgress,
} from './ocr';

describe('extractTextFromImage', () => {
  it('rechaza archivos que no son imagen sin ejecutar el motor OCR', async () => {
    const engine = vi.fn();
    const file = new File(['hola'], 'lista.txt', { type: 'text/plain' });

    const res = await extractTextFromImage(file, undefined, engine);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/imagen válido/i);
    }
    expect(engine).not.toHaveBeenCalled();
  });

  it('reporta progreso y retorna el texto reconocido cuando la imagen es válida', async () => {
    const progressEvents: OcrProgress[] = [];
    const file = new File(['fake-png'], 'lista.png', { type: 'image/png' });

    const engine = vi.fn(async (_file: File, onProgress?: (p: OcrProgress) => void) => {
      onProgress?.({ status: 'Leyendo nombres de la imagen…', progress: 50 });
      return '1. Adrian\n2. Walter\n';
    });

    const res = await extractTextFromImage(file, (p) => progressEvents.push(p), engine);
    expect(res).toEqual({ ok: true, text: '1. Adrian\n2. Walter', provider: 'tesseract' });
    expect(progressEvents.some((e) => e.progress === 50)).toBe(true);
    expect(progressEvents.at(-1)?.progress).toBe(100);
  });

  it('reporta error explícito si la imagen no contiene texto legible', async () => {
    const file = new File(['fake-jpg'], 'vacia.jpg', { type: 'image/jpeg' });
    const engine = vi.fn(async () => '   \n  ');

    const res = await extractTextFromImage(file, undefined, engine);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/no se detectó texto legible/i);
    }
  });

  it('captura errores del motor OCR y devuelve mensaje explícito', async () => {
    const file = new File(['fake-jpg'], 'rota.jpg', { type: 'image/jpeg' });
    const engine = vi.fn(async () => {
      throw new Error('WASM error');
    });

    const res = await extractTextFromImage(file, undefined, engine);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/no se pudo procesar la imagen/i);
    }
  });

  it('invierte colores cuando la imagen es oscura (modo oscuro) y conserva polaridad en fondo claro', () => {
    // 3 píxeles oscuros (fondo #111) + 1 píxel claro (texto #eee) => promedio oscuro -> invertir
    const darkPixels = new Uint8ClampedArray([
      17, 17, 17, 255,
      17, 17, 17, 255,
      17, 17, 17, 255,
      240, 240, 240, 255,
    ]);
    const darkRes = normalizeOcrPixels(darkPixels);
    expect(darkRes.inverted).toBe(true);
    // El fondo pasó a claro (>200) y el texto pasó a oscuro (<50)
    expect(darkPixels[0]).toBeGreaterThan(200);
    expect(darkPixels[12]).toBeLessThan(50);

    // 3 píxeles claros (fondo) + 1 píxel oscuro (texto) => no invertir
    const lightPixels = new Uint8ClampedArray([
      245, 245, 245, 255,
      245, 245, 245, 255,
      245, 245, 245, 255,
      20, 20, 20, 255,
    ]);
    const lightRes = normalizeOcrPixels(lightPixels);
    expect(lightRes.inverted).toBe(false);
    expect(lightPixels[0]).toBeGreaterThan(200);
    expect(lightPixels[12]).toBeLessThan(50);
  });

  it('extrae imagen desde clipboardData / DataTransfer', () => {
    const imgFile = new File(['png'], 'captura.png', { type: 'image/png' });
    const fakeDataTransfer = {
      items: [
        {
          kind: 'file',
          type: 'image/png',
          getAsFile: () => imgFile,
        },
      ],
      files: [],
    } as unknown as DataTransfer;

    expect(extractImageFromDataTransfer(fakeDataTransfer)).toBe(imgFile);
    expect(extractImageFromDataTransfer(null)).toBeNull();
  });

  it('lee imagen desde navigator.clipboard.read() o reporta error explícito si no hay imagen', async () => {
    const blob = new Blob(['png-bytes'], { type: 'image/png' });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        read: vi.fn().mockResolvedValue([
          {
            types: ['image/png'],
            getType: vi.fn().mockResolvedValue(blob),
          },
        ]),
      },
      configurable: true,
    });

    const okRes = await readImageFromClipboard();
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.file.type).toBe('image/png');
    }

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        read: vi.fn().mockResolvedValue([{ types: ['text/plain'], getType: vi.fn() }]),
      },
      configurable: true,
    });

    const emptyRes = await readImageFromClipboard();
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) {
      expect(emptyRes.error).toMatch(/ninguna imagen/i);
    }
  });

  it('conserva anti-aliasing con polaridad oscura sobre fondo claro', () => {
    const w = 10;
    const h = 10;
    const pixels = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const val = i === 55 ? 20 : 240;
      pixels[i * 4] = val;
      pixels[i * 4 + 1] = val;
      pixels[i * 4 + 2] = val;
      pixels[i * 4 + 3] = 255;
    }

    const res = normalizeOcrPixels(pixels, w, h);
    expect(res.inverted).toBe(false);
    expect(pixels[0]).toBeGreaterThan(230); // fondo claro
    expect(pixels[55 * 4]).toBeLessThan(30); // texto oscuro
  });

  it('filtra líneas con baja confianza de OCR sin recortar letras de líneas válidas', () => {
    const filtered = extractReliableText('fallback', [
      { text: 'ere-day', confidence: 25 },
      { text: 'Jonathan', confidence: 78 },
      { text: 'Adrian', confidence: 88 },
    ]);

    expect(filtered).toBe('Jonathan\nAdrian');
  });
});
