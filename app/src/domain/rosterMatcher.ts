import type { DetailedParsedPlayer, ParsedPlayer } from './textListParser';

export interface RosterEntry {
  name: string;
  level: number;
  updatedAt: number;
}

export function normalizePlayerKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function firstToken(normalized: string): string {
  return normalized.split(' ')[0] ?? '';
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;

  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      if (a[i - 1] === b[j - 1]) {
        dp[i] = prev;
      } else {
        dp[i] = 1 + Math.min(prev, dp[i], dp[i - 1]);
      }
      prev = temp;
    }
  }
  return dp[a.length];
}

/**
 * Busca el nivel guardado de un participante en el catálogo local usando:
 * 1) Coincidencia exacta normalizada (sin tildes ni mayúsculas).
 * 2) Coincidencia por primer nombre si no hay ambigüedad en el catálogo.
 * 3) Tolerancia conservadora (distancia 1 en nombres >= 5 letras) si hay una única coincidencia.
 */
export function matchRosterLevel(
  name: string,
  roster: readonly RosterEntry[],
): number | null {
  const key = normalizePlayerKey(name);
  if (!key) return null;

  // 1. Coincidencia exacta normalizada
  const exact = roster.find((entry) => normalizePlayerKey(entry.name) === key);
  if (exact) return exact.level;

  // 2. Coincidencia por primer nombre sin ambigüedad (ignorar teléfonos con +)
  if (!key.startsWith('+')) {
    const token = firstToken(key);
    if (token.length >= 3) {
      const tokenMatches = roster.filter(
        (entry) => firstToken(normalizePlayerKey(entry.name)) === token,
      );
      if (tokenMatches.length === 1) {
        return tokenMatches[0].level;
      }
    }
  }

  // 3. Tolerancia conservadora de OCR (distancia <= 1 en nombres >= 6 caracteres)
  if (key.length >= 6 && !key.startsWith('+')) {
    const fuzzyMatches = roster.filter((entry) => {
      const entryKey = normalizePlayerKey(entry.name);
      return entryKey.length >= 6 && levenshtein(key, entryKey) <= 1;
    });
    if (fuzzyMatches.length === 1) {
      return fuzzyMatches[0].level;
    }
  }

  return null;
}

/**
 * Aplica niveles del catálogo a jugadores importados que no traen un nivel explícito en el texto.
 */
export function applyRosterLevels(
  players: readonly DetailedParsedPlayer[],
  roster: readonly RosterEntry[],
): Array<ParsedPlayer & { matchedFromRoster: boolean }> {
  return players.map((player) => {
    if (player.hasExplicitLevel) {
      return { name: player.name, level: player.level, matchedFromRoster: false };
    }
    const matched = matchRosterLevel(player.name, roster);
    if (matched !== null) {
      return { name: player.name, level: matched, matchedFromRoster: true };
    }
    return { name: player.name, level: player.level, matchedFromRoster: false };
  });
}
