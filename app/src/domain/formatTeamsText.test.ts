import { describe, expect, it } from 'vitest';
import { formatTeamsText } from './formatTeamsText';
import type { TeamResult } from './teamBalancer';

describe('formatTeamsText', () => {
  it('formatea los equipos con encabezado, nivel total, promedio y lista de jugadores', () => {
    const teams: TeamResult[] = [
      {
        index: 1,
        players: [
          { name: 'Adrian', level: 4 },
          { name: 'Mino', level: 3 },
        ],
        totalLevel: 7,
        averageLevel: 3.5,
      },
      {
        index: 2,
        players: [
          { name: 'Walter', level: 4 },
          { name: 'Betho', level: 3 },
        ],
        totalLevel: 7,
        averageLevel: 3.5,
      },
    ];

    const text = formatTeamsText(teams);
    expect(text).toContain('EQUIPO 1 (Nivel 7 · Prom 3.5)');
    expect(text).toContain('- Adrian');
    expect(text).toContain('- Mino');
    expect(text).toContain('EQUIPO 2 (Nivel 7 · Prom 3.5)');
    expect(text).toContain('- Walter');
    expect(text).toContain('- Betho');
  });
});
