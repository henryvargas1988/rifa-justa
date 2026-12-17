import { describe, expect, it } from 'vitest';
import { formatOptionsText } from './formatTeamsText';
import type { DrawOption } from './teamBalancer';

describe('formatOptionsText', () => {
  const sampleOptions: DrawOption[] = [
    {
      optionIndex: 1,
      maxLevelDiff: 0,
      teams: [
        {
          index: 1,
          players: [
            { name: 'Adrian', level: 5 },
            { name: 'Mino', level: 3 },
          ],
          totalLevel: 8,
          averageLevel: 4,
        },
        {
          index: 2,
          players: [
            { name: 'Walter', level: 4 },
            { name: 'Betho', level: 4 },
          ],
          totalLevel: 8,
          averageLevel: 4,
        },
      ],
    },
    {
      optionIndex: 2,
      maxLevelDiff: 0,
      teams: [
        {
          index: 1,
          players: [
            { name: 'Adrian', level: 5 },
            { name: 'Betho', level: 4 },
          ],
          totalLevel: 9,
          averageLevel: 4.5,
        },
        {
          index: 2,
          players: [
            { name: 'Walter', level: 4 },
            { name: 'Mino', level: 3 },
          ],
          totalLevel: 7,
          averageLevel: 3.5,
        },
      ],
    },
  ];

  it('formatea equipos sin niveles individuales ni promedios cuando hay 1 opción', () => {
    const text = formatOptionsText([sampleOptions[0]]);
    expect(text).toContain('EQUIPO 1');
    expect(text).toContain('- Adrian');
    expect(text).toContain('EQUIPO 2');
    expect(text).toContain('- Walter');
    expect(text).not.toMatch(/Nivel|Prom|N5|N4|N3/i);
  });

  it('incluye encabezados OPCIÓN 1 y OPCIÓN 2 cuando hay múltiples opciones sin niveles', () => {
    const text = formatOptionsText(sampleOptions);
    expect(text).toContain('OPCIÓN 1');
    expect(text).toContain('OPCIÓN 2');
    expect(text).not.toMatch(/Nivel|Prom|N5|N4|N3/i);
  });
});
