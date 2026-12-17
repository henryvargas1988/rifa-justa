import { describe, expect, it } from 'vitest';
import { mergeAndSortOcrBatches, mergeAndSortOcrEntries } from './ocrEntries';

describe('mergeAndSortOcrEntries', () => {
  it('ordena cronológicamente del registro más temprano al más reciente y conserva empates', () => {
    const batch1 = [
      { name: 'Daniel', timestamp: '2026-11-11T09:58' },
      { name: 'Betho', timestamp: '2026-11-11T09:58' },
      { name: 'Victor', timestamp: '2026-11-11T10:02' },
      { name: 'Jonathan', timestamp: '2026-11-11T20:17' },
      { name: '~Charbel', timestamp: '2026-11-11T20:30' },
    ];

    const merged = mergeAndSortOcrEntries([], batch1);
    expect(merged.map((e) => e.name)).toEqual([
      'Daniel',
      'Betho',
      'Victor',
      'Jonathan',
      '~Charbel',
    ]);
  });

  it('combina 2 imágenes aunque se suban en distinto orden y respeta prioridad en el mismo minuto', () => {
    // Captura 1 (arriba/reciente): ya ordenada cronológicamente por /api/ocr-names
    const topScreenshot = [
      { name: 'Daniel', timestamp: '2026-11-11T09:58' },
      { name: 'Betho', timestamp: '2026-11-11T09:58' },
      { name: 'Victor', timestamp: '2026-11-11T10:02' },
    ];
    // Captura 2 (abajo/antigua): Carlos se apuntó antes que Daniel en el mismo minuto 9:58
    const bottomScreenshot = [
      { name: 'Carlos', timestamp: '2026-11-11T09:58' },
      { name: 'Daniel', timestamp: '2026-11-11T09:58' },
    ];

    // Orden normal (arriba luego abajo)
    expect(
      mergeAndSortOcrBatches([topScreenshot, bottomScreenshot]).map((e) => e.name),
    ).toEqual(['Carlos', 'Daniel', 'Betho', 'Victor']);

    // Orden inverso (abajo luego arriba) -> mismo resultado
    expect(
      mergeAndSortOcrBatches([bottomScreenshot, topScreenshot]).map((e) => e.name),
    ).toEqual(['Carlos', 'Daniel', 'Betho', 'Victor']);
  });

  it('deduplica nombres truncados de WhatsApp entre 2 capturas sin crear falsos duplicados', () => {
    const batch1 = [
      { name: 'Walter Esteban Lui...', timestamp: '2026-11-11T10:15' },
      { name: 'Jonathan Cedeno M...', timestamp: '2026-11-11T20:17' },
    ];
    const batch2 = [
      { name: 'Walter Esteban Luis Primo', timestamp: '2026-11-11T10:15' },
      { name: 'Jonathan Cedeno Mejengas', timestamp: '2026-11-11T20:17' },
    ];

    const merged = mergeAndSortOcrBatches([batch1, batch2]);
    expect(merged.map((e) => e.name)).toEqual([
      'Walter Esteban Luis Primo',
      'Jonathan Cedeno Mejengas',
    ]);
  });

  it('combina 2 imágenes, deduplica solapamientos y mantiene orden global por hora', () => {
    const screenshot1 = [
      { name: 'Jonathan', timestamp: '2026-11-11T20:17' },
      { name: 'Sebas', timestamp: '2026-11-11T10:23' },
      { name: 'Walter', timestamp: '2026-11-11T10:15' },
    ];
    const screenshot2 = [
      { name: 'Walter (4)', timestamp: '2026-11-11T10:15' },
      { name: 'Gabo', timestamp: '2026-11-11T10:03' },
      { name: 'Aarón', timestamp: '2026-11-11T10:04' },
    ];

    const merged = mergeAndSortOcrEntries(screenshot1, screenshot2);
    expect(merged.map((e) => e.name)).toEqual([
      'Gabo',
      'Aarón',
      'Walter (4)',
      'Sebas',
      'Jonathan',
    ]);
  });

  it('conserva el orden original cuando no hay timestamps', () => {
    const batch1 = [
      { name: 'Gabo', timestamp: null },
      { name: 'Walter', timestamp: null },
    ];
    const batch2 = [
      { name: 'walter', timestamp: null },
      { name: 'Adrian', timestamp: null },
    ];

    const merged = mergeAndSortOcrEntries(batch1, batch2);
    expect(merged.map((e) => e.name)).toEqual(['Gabo', 'Walter', 'Adrian']);
  });
});
