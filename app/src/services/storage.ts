export interface StoredPlayer {
  id: string;
  name: string;
  level: number;
}

const PLAYERS_KEY = 'rifa_justa_players_v1';
const TEAM_COUNT_KEY = 'rifa_justa_team_count_v1';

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
