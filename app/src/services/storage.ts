import { normalizePlayerKey, type RosterEntry } from '../domain/rosterMatcher';
import type { DrawOption } from '../domain/teamBalancer';
import { isValidTeamColorId } from '../domain/teamColors';

export interface StoredPlayer {
  id: string;
  name: string;
  level: number;
}

const PLAYERS_KEY = 'rifa_justa_players_v1';
const TEAM_COUNT_KEY = 'rifa_justa_team_count_v1';
const OPTION_COUNT_KEY = 'rifa_justa_option_count_v1';
const DRAW_OPTIONS_KEY = 'rifa_justa_draw_options_v1';
const ROSTER_KEY = 'rifa_justa_roster_v1';
const TEAM_COLORS_KEY = 'rifa_justa_team_colors_v1';

function isValidPlayer(value: unknown): value is StoredPlayer {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    typeof item.level === 'number' &&
    Number.isInteger(item.level) &&
    item.level >= 1 &&
    item.level <= 5
  );
}

export function loadPlayers(): StoredPlayer[] {
  try {
    const raw = window.localStorage.getItem(PLAYERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidPlayer);
  } catch {
    return [];
  }
}

export function savePlayers(players: readonly StoredPlayer[]): void {
  try {
    window.localStorage.setItem(PLAYERS_KEY, JSON.stringify(players));
  } catch {
    // Si localStorage está bloqueado o lleno, no interrumpimos la sesión activa.
  }
}

export function loadTeamCount(fallback = 2): number {
  try {
    const raw = window.localStorage.getItem(TEAM_COUNT_KEY);
    if (!raw) return fallback;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 2 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveTeamCount(teamCount: number): void {
  if (!Number.isInteger(teamCount) || teamCount < 2) return;
  try {
    window.localStorage.setItem(TEAM_COUNT_KEY, String(teamCount));
  } catch {
    // Ignorar fallo de cuota.
  }
}

function isValidRosterEntry(value: unknown): value is RosterEntry {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    typeof item.level === 'number' &&
    Number.isInteger(item.level) &&
    item.level >= 1 &&
    item.level <= 5 &&
    typeof item.updatedAt === 'number'
  );
}

export function loadRoster(): RosterEntry[] {
  try {
    const raw = window.localStorage.getItem(ROSTER_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRosterEntry);
  } catch {
    return [];
  }
}

export function saveRoster(roster: readonly RosterEntry[]): void {
  try {
    window.localStorage.setItem(ROSTER_KEY, JSON.stringify(roster));
  } catch {
    // Ignorar fallo de cuota.
  }
}

export function upsertRosterEntries(
  currentRoster: readonly RosterEntry[],
  players: readonly Pick<StoredPlayer, 'name' | 'level'>[],
): RosterEntry[] {
  const byKey = new Map<string, RosterEntry>();
  for (const entry of currentRoster) {
    byKey.set(normalizePlayerKey(entry.name), entry);
  }

  const now = Date.now();
  for (const player of players) {
    const trimmed = player.name.trim();
    if (!trimmed) continue;
    if (!Number.isInteger(player.level) || player.level < 1 || player.level > 5) continue;
    byKey.set(normalizePlayerKey(trimmed), {
      name: trimmed,
      level: player.level,
      updatedAt: now,
    });
  }

  return Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function loadTeamColors(): string[] {
  try {
    const raw = window.localStorage.getItem(TEAM_COLORS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => (typeof item === 'string' && isValidTeamColorId(item) ? item : ''));
  } catch {
    return [];
  }
}

export function saveTeamColors(colors: readonly string[]): void {
  try {
    window.localStorage.setItem(TEAM_COLORS_KEY, JSON.stringify(colors));
  } catch {
    // Ignorar fallo de cuota.
  }
}

export function loadOptionCount(fallback = 1): number {
  try {
    const raw = window.localStorage.getItem(OPTION_COUNT_KEY);
    if (!raw) return fallback;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveOptionCount(count: number): void {
  try {
    const clamped = Math.min(5, Math.max(1, Math.round(count)));
    window.localStorage.setItem(OPTION_COUNT_KEY, String(clamped));
  } catch {
    // Ignorar fallo de cuota.
  }
}

export function loadDrawOptions(): DrawOption[] | null {
  try {
    const raw = window.localStorage.getItem(DRAW_OPTIONS_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed.every(
      (opt) =>
        opt &&
        typeof opt === 'object' &&
        typeof (opt as DrawOption).optionIndex === 'number' &&
        Array.isArray((opt as DrawOption).teams),
    );
    return valid ? (parsed as DrawOption[]) : null;
  } catch {
    return null;
  }
}

export function saveDrawOptions(options: readonly DrawOption[] | null): void {
  try {
    if (!options || options.length === 0) {
      window.localStorage.removeItem(DRAW_OPTIONS_KEY);
    } else {
      window.localStorage.setItem(DRAW_OPTIONS_KEY, JSON.stringify(options));
    }
  } catch {
    // Ignorar fallo de cuota.
  }
}
