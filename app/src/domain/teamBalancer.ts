export interface Player {
  id?: string;
  name: string;
  level: number;
}

export interface TeamResult {
  index: number;
  players: Player[];
  totalLevel: number;
  averageLevel: number;
}

export interface DrawOptions {
  players: Player[];
  teamCount: number;
  rng?: () => number;
}

export type DrawOutcome =
  | {
      ok: true;
      teams: TeamResult[];
      maxLevelDiff: number;
    }
  | {
      ok: false;
      error: string;
    };

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sumLevels(players: readonly Player[]): number {
  return players.reduce((acc, p) => acc + p.level, 0);
}

function evaluateBalance(sums: readonly number[], idealSum: number): { diff: number; sqError: number } {
  let min = Infinity;
  let max = -Infinity;
  let sqError = 0;
  for (const s of sums) {
    if (s < min) min = s;
    if (s > max) max = s;
    const delta = s - idealSum;
    sqError += delta * delta;
  }
  return { diff: max - min, sqError };
}

function validateInput(players: Player[], teamCount: number): string | null {
  if (!Number.isInteger(teamCount) || teamCount < 2) {
    return 'Se requieren al menos 2 equipos (número entero).';
  }
  if (!Array.isArray(players) || players.length < teamCount) {
    return `Se necesitan al menos ${teamCount} participantes para armar ${teamCount} equipos.`;
  }
  for (const player of players) {
    const trimmed = typeof player.name === 'string' ? player.name.trim() : '';
    if (!trimmed) {
      return 'Todos los participantes deben tener un nombre válido.';
    }
    if (!Number.isInteger(player.level) || player.level < 1 || player.level > 5) {
      return `El nivel de "${trimmed}" debe ser un número entero entre 1 y 5.`;
    }
  }
  return null;
}

/**
 * Reparte participantes en K equipos equilibrados minimizando la diferencia de nivel total
 * y manteniendo la diferencia de tamaño en como máximo 1 jugador.
 */
export function drawBalancedTeams({
  players,
  teamCount,
  rng = Math.random,
}: DrawOptions): DrawOutcome {
  const validationError = validateInput(players, teamCount);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const normalizedPlayers: Player[] = players.map((p) => ({
    ...p,
    name: p.name.trim(),
  }));

  // Barajar globalmente antes de agrupar/ordenar por nivel para variar empates.
  const ordered = shuffle(normalizedPlayers, rng).sort((a, b) => b.level - a.level);

  const totalPlayers = ordered.length;
  const baseSize = Math.floor(totalPlayers / teamCount);
  const remainder = totalPlayers % teamCount;

  // Asignar qué equipos tienen cupo extra de manera aleatoria cuando N no es múltiplo de K.
  const slotIndices = shuffle(
    Array.from({ length: teamCount }, (_, i) => i),
    rng,
  );
  const capacities = new Array<number>(teamCount).fill(baseSize);
  for (let i = 0; i < remainder; i++) {
    capacities[slotIndices[i]] = baseSize + 1;
  }

  const buckets: Player[][] = Array.from({ length: teamCount }, () => []);
  const sums = new Array<number>(teamCount).fill(0);

  // Asignación greedy inicial: cada jugador va al equipo con cupo y menor suma actual.
  for (const player of ordered) {
    const candidateOrder = shuffle(
      Array.from({ length: teamCount }, (_, i) => i),
      rng,
    );
    let bestTeam = -1;
    for (const idx of candidateOrder) {
      if (buckets[idx].length >= capacities[idx]) continue;
      if (
        bestTeam === -1 ||
        sums[idx] < sums[bestTeam] ||
        (sums[idx] === sums[bestTeam] && buckets[idx].length < buckets[bestTeam].length)
      ) {
        bestTeam = idx;
      }
    }
    buckets[bestTeam].push(player);
    sums[bestTeam] += player.level;
  }

  // Mejora local por intercambios 1-a-1 para reducir la diferencia de nivel total.
  const idealSum = sumLevels(ordered) / teamCount;
  const maxIterations = totalPlayers * totalPlayers;
  for (let iter = 0; iter < maxIterations; iter++) {
    let improved = false;
    let currentScore = evaluateBalance(sums, idealSum);

    outer: for (let a = 0; a < teamCount; a++) {
      for (let b = a + 1; b < teamCount; b++) {
        for (let i = 0; i < buckets[a].length; i++) {
          for (let j = 0; j < buckets[b].length; j++) {
            const pa = buckets[a][i];
            const pb = buckets[b][j];
            if (pa.level === pb.level) continue;

            const prevA = sums[a];
            const prevB = sums[b];
            sums[a] = prevA - pa.level + pb.level;
            sums[b] = prevB - pb.level + pa.level;

            const nextScore = evaluateBalance(sums, idealSum);
            const isBetter =
              nextScore.diff < currentScore.diff ||
              (nextScore.diff === currentScore.diff && nextScore.sqError < currentScore.sqError - 1e-9);

            if (isBetter) {
              buckets[a][i] = pb;
              buckets[b][j] = pa;
              currentScore = nextScore;
              improved = true;
              break outer;
            }

            sums[a] = prevA;
            sums[b] = prevB;
          }
        }
      }
    }

    if (!improved) break;
  }

  // Barajar el orden final de equipos y jugadores dentro de cada equipo.
  const finalOrder = shuffle(
    Array.from({ length: teamCount }, (_, i) => i),
    rng,
  );

  const teams: TeamResult[] = finalOrder.map((bucketIdx, pos) => {
    const teamPlayers = shuffle(buckets[bucketIdx], rng);
    const totalLevel = sumLevels(teamPlayers);
    const averageLevel = Math.round((totalLevel / teamPlayers.length) * 100) / 100;
    return {
      index: pos + 1,
      players: teamPlayers,
      totalLevel,
      averageLevel,
    };
  });

  const maxLevelDiff = evaluateBalance(
    teams.map((t) => t.totalLevel),
    idealSum,
  ).diff;

  return { ok: true, teams, maxLevelDiff };
}

export interface DrawOption {
  optionIndex: number;
  teams: TeamResult[];
  maxLevelDiff: number;
}

export interface MultiDrawOptions {
  players: Player[];
  teamCount: number;
  optionCount: number;
  rng?: () => number;
}

export type MultiDrawOutcome =
  | {
      ok: true;
      options: DrawOption[];
    }
  | {
      ok: false;
      error: string;
    };

function optionSignature(teams: readonly TeamResult[]): string {
  return teams
    .map((t) =>
      t.players
        .map((p) => p.name.trim().toLowerCase())
        .sort()
        .join(','),
    )
    .sort()
    .join('|');
}

/**
 * Genera M >= 1 opciones de sorteo equilibrado procurando combinaciones distintas entre sí.
 */
export function generateDrawOptions({
  players,
  teamCount,
  optionCount,
  rng = Math.random,
}: MultiDrawOptions): MultiDrawOutcome {
  if (!Number.isInteger(optionCount) || optionCount < 1) {
    return { ok: false, error: 'Se requiere al menos 1 opción de sorteo (número entero).' };
  }

  const options: DrawOption[] = [];
  const seen = new Set<string>();
  const maxAttemptsPerOption = 12;

  for (let i = 0; i < optionCount; i++) {
    let chosen: { teams: TeamResult[]; maxLevelDiff: number } | null = null;

    for (let attempt = 0; attempt < maxAttemptsPerOption; attempt++) {
      const outcome = drawBalancedTeams({ players, teamCount, rng });
      if (!outcome.ok) {
        return { ok: false, error: outcome.error };
      }

      const sig = optionSignature(outcome.teams);
      chosen = { teams: outcome.teams, maxLevelDiff: outcome.maxLevelDiff };
      if (!seen.has(sig)) {
        seen.add(sig);
        break;
      }
    }

    if (chosen) {
      options.push({
        optionIndex: i + 1,
        teams: chosen.teams,
        maxLevelDiff: chosen.maxLevelDiff,
      });
    }
  }

  return { ok: true, options };
}
