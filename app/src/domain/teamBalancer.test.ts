import { describe, expect, it } from 'vitest';
import { drawBalancedTeams, generateDrawOptions, type Player } from './teamBalancer';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('drawBalancedTeams - validaciones de entrada', () => {
  it('rechaza menos de 2 equipos', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 3 },
      { name: 'Walter', level: 3 },
    ];
    const res = drawBalancedTeams({ players, teamCount: 1 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/al menos 2 equipos/i);
    }
  });

  it('rechaza teamCount no entero', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 3 },
      { name: 'Walter', level: 3 },
      { name: 'Mino', level: 3 },
    ];
    const res = drawBalancedTeams({ players, teamCount: 2.5 });
    expect(res.ok).toBe(false);
  });

  it('rechaza menos jugadores que equipos', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 4 },
      { name: 'Walter', level: 3 },
    ];
    const res = drawBalancedTeams({ players, teamCount: 3 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/al menos 3 participantes/i);
    }
  });

  it('rechaza participantes con nombre vacío o solo espacios', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 4 },
      { name: '   ', level: 3 },
    ];
    const res = drawBalancedTeams({ players, teamCount: 2 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/nombre/i);
    }
  });

  it('rechaza participantes con nivel fuera de 1..5 o no entero', () => {
    const low = drawBalancedTeams({
      players: [
        { name: 'Adrian', level: 0 },
        { name: 'Walter', level: 3 },
      ],
      teamCount: 2,
    });
    expect(low.ok).toBe(false);

    const high = drawBalancedTeams({
      players: [
        { name: 'Adrian', level: 6 },
        { name: 'Walter', level: 3 },
      ],
      teamCount: 2,
    });
    expect(high.ok).toBe(false);

    const decimal = drawBalancedTeams({
      players: [
        { name: 'Adrian', level: 3.5 },
        { name: 'Walter', level: 3 },
      ],
      teamCount: 2,
    });
    expect(decimal.ok).toBe(false);
  });
});

describe('drawBalancedTeams - reparto y equilibrio', () => {
  it('reparte todos los jugadores sin duplicados ni omisiones y con diferencia máxima de 1 jugador', () => {
    const players: Player[] = [
      { id: '1', name: 'Adrian', level: 5 },
      { id: '2', name: 'Mino', level: 4 },
      { id: '3', name: 'Jose Daniel', level: 4 },
      { id: '4', name: 'Victor', level: 3 },
      { id: '5', name: 'Fer', level: 3 },
      { id: '6', name: 'Daniel', level: 2 },
      { id: '7', name: 'Walter', level: 2 },
    ];

    const res = drawBalancedTeams({ players, teamCount: 3, rng: seededRng(42) });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.teams).toHaveLength(3);

    const sizes = res.teams.map((t) => t.players.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);

    const assignedNames = res.teams.flatMap((t) => t.players.map((p) => p.name));
    expect(assignedNames).toHaveLength(players.length);
    expect(new Set(assignedNames)).toEqual(new Set(players.map((p) => p.name)));
  });

  it('minimiza la diferencia de nivel total entre equipos (2 equipos)', () => {
    const players: Player[] = [
      { name: 'P1', level: 5 },
      { name: 'P2', level: 5 },
      { name: 'P3', level: 4 },
      { name: 'P4', level: 4 },
      { name: 'P5', level: 2 },
      { name: 'P6', level: 2 },
      { name: 'P7', level: 1 },
      { name: 'P8', level: 1 },
    ];

    const res = drawBalancedTeams({ players, teamCount: 2, rng: seededRng(7) });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Suma total = 24, óptimo exacto = 12 vs 12 (maxLevelDiff = 0)
    expect(res.maxLevelDiff).toBe(0);
    expect(res.teams[0].totalLevel).toBe(12);
    expect(res.teams[1].totalLevel).toBe(12);
    expect(res.teams[0].averageLevel).toBe(3);
    expect(res.teams[1].averageLevel).toBe(3);
  });

  it('minimiza la diferencia de nivel con K=3 equipos y tamaños desiguales', () => {
    const players: Player[] = [
      { name: 'A', level: 5 },
      { name: 'B', level: 5 },
      { name: 'C', level: 4 },
      { name: 'D', level: 3 },
      { name: 'E', level: 3 },
      { name: 'F', level: 2 },
      { name: 'G', level: 2 },
      { name: 'H', level: 1 },
    ];
    // Total = 25 en 3 equipos -> óptimo posible tiene sumas [9, 8, 8] => diff = 1
    const res = drawBalancedTeams({ players, teamCount: 3, rng: seededRng(99) });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.maxLevelDiff).toBeLessThanOrEqual(1);
    for (const team of res.teams) {
      const sum = team.players.reduce((acc, p) => acc + p.level, 0);
      expect(team.totalLevel).toBe(sum);
      expect(team.averageLevel).toBe(Math.round((sum / team.players.length) * 100) / 100);
    }
  });

  it('produce combinaciones distintas con distintas fuentes rng cuando hay empates', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 3 },
      { name: 'Mino', level: 3 },
      { name: 'Walter', level: 3 },
      { name: 'Betho', level: 3 },
      { name: 'Gabo', level: 3 },
      { name: 'Mario', level: 3 },
      { name: 'Fer', level: 3 },
      { name: 'Daniel', level: 3 },
    ];

    const signatures = new Set<string>();
    for (let seed = 1; seed <= 10; seed++) {
      const res = drawBalancedTeams({ players, teamCount: 2, rng: seededRng(seed) });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.maxLevelDiff).toBe(0);
        const sig = res.teams
          .map((t) =>
            t.players
              .map((p) => p.name)
              .sort()
              .join(','),
          )
          .sort()
          .join('|');
        signatures.add(sig);
      }
    }

    expect(signatures.size).toBeGreaterThan(1);
  });
});

describe('generateDrawOptions - múltiples opciones', () => {
  it('rechaza optionCount menor a 1 o no entero', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 3 },
      { name: 'Walter', level: 3 },
    ];
    expect(generateDrawOptions({ players, teamCount: 2, optionCount: 0 }).ok).toBe(false);
    expect(generateDrawOptions({ players, teamCount: 2, optionCount: 1.5 }).ok).toBe(false);
  });

  it('genera M opciones enumeradas y procura combinaciones distintas entre sí', () => {
    const players: Player[] = [
      { name: 'Adrian', level: 3 },
      { name: 'Mino', level: 3 },
      { name: 'Walter', level: 3 },
      { name: 'Betho', level: 3 },
      { name: 'Gabo', level: 3 },
      { name: 'Mario', level: 3 },
      { name: 'Fer', level: 3 },
      { name: 'Daniel', level: 3 },
    ];

    const res = generateDrawOptions({
      players,
      teamCount: 2,
      optionCount: 3,
      rng: seededRng(123),
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.options).toHaveLength(3);
    expect(res.options.map((o) => o.optionIndex)).toEqual([1, 2, 3]);
    for (const opt of res.options) {
      expect(opt.teams).toHaveLength(2);
      expect(opt.maxLevelDiff).toBe(0);
    }
  });
});
