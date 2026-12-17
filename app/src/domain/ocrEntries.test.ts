import { describe, expect, it } from 'vitest';
import { mergeAndSortOcrEntries } from './ocrEntries';

describe('mergeAndSortOcrEntries', () => {
  it('ordena cronológicamente del registro más temprano al más reciente y conserva empates', () => {
    const batch1 = [
      { name: 'You', timestamp: '2026-11-11T09:58' },
      { name: '~Charbel', timestamp: '2026-11-11T20:30' },
      { name: 'Jonathan', timestamp: '2026-11-11T20:17' },
      { name: 'Victor', timestamp: '2026-11-11T10:02' },
      { name: 'Betho', timestamp: '2026-11-11T09:58' },
    ];

    const merged = mergeAndSortOcrEntries([], batch1);
    expect(merged.map((e) => e.name)).toEqual([
      'You',
      'Betho',
      'Victor',
      'Jonathan',
      '~Charbel',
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
