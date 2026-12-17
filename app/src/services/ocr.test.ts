import { describe, expect, it, vi } from 'vitest';
import { extractTextFromImage, type OcrProgress } from './ocr';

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
    expect(res).toEqual({ ok: true, text: '1. Adrian\n2. Walter' });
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
});
