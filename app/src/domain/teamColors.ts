export interface TeamColorPreset {
  id: string;
  label: string;
  bg: string;
  text: string;
  pillBg: string;
  pillBorder: string;
  divider: string;
  swatch: string;
}

export const TEAM_COLOR_PRESETS: readonly TeamColorPreset[] = [
  {
    id: 'black',
    label: 'Negro',
    bg: '#050608',
    text: '#f8fafc',
    pillBg: '#111318',
    pillBorder: '#262932',
    divider: '#334155',
    swatch: '#0b0d12',
  },
  {
    id: 'white',
    label: 'Blanco',
    bg: '#ffffff',
    text: '#111827',
    pillBg: '#f3f4f6',
    pillBorder: '#e2e8f0',
    divider: '#cbd5e1',
    swatch: '#ffffff',
  },
  {
    id: 'red',
    label: 'Rojo',
    bg: '#991b1b',
    text: '#ffffff',
    pillBg: '#7f1d1d',
    pillBorder: '#b91c1c',
    divider: '#fca5a5',
    swatch: '#dc2626',
  },
  {
    id: 'blue',
    label: 'Azul',
    bg: '#1e40af',
    text: '#ffffff',
    pillBg: '#1e3a8a',
    pillBorder: '#3b82f6',
    divider: '#93c5fd',
    swatch: '#2563eb',
  },
  {
    id: 'green',
    label: 'Verde',
    bg: '#166534',
    text: '#ffffff',
    pillBg: '#14532d',
    pillBorder: '#22c55e',
    divider: '#86efac',
    swatch: '#16a34a',
  },
  {
    id: 'yellow',
    label: 'Amarillo',
    bg: '#facc15',
    text: '#111827',
    pillBg: '#fef08a',
    pillBorder: '#eab308',
    divider: '#ca8a04',
    swatch: '#facc15',
  },
  {
    id: 'orange',
    label: 'Naranja',
    bg: '#c2410c',
    text: '#ffffff',
    pillBg: '#9a3412',
    pillBorder: '#f97316',
    divider: '#fdba74',
    swatch: '#ea580c',
  },
  {
    id: 'purple',
    label: 'Morado',
    bg: '#6b21a8',
    text: '#ffffff',
    pillBg: '#581c87',
    pillBorder: '#a855f7',
    divider: '#d8b4fe',
    swatch: '#9333ea',
  },
];

export const DEFAULT_TEAM_COLOR_IDS: readonly string[] = [
  'black',
  'white',
  'red',
  'blue',
  'green',
  'yellow',
  'orange',
  'purple',
];

const PRESET_BY_ID = new Map(TEAM_COLOR_PRESETS.map((preset) => [preset.id, preset]));

export function isValidTeamColorId(id: string): boolean {
  return PRESET_BY_ID.has(id);
}

/**
 * Retorna el preset de color para el equipo `teamIndex` (1-based).
 * Defaults: 1 = Negro, 2 = Blanco, 3 = Rojo, 4 = Azul.
 */
export function getTeamColorPreset(
  teamIndex: number,
  customColorIds: readonly string[] = [],
): TeamColorPreset {
  const pos = Math.max(0, teamIndex - 1);
  const customId = customColorIds[pos];
  if (customId && PRESET_BY_ID.has(customId)) {
    return PRESET_BY_ID.get(customId)!;
  }
  const defaultId = DEFAULT_TEAM_COLOR_IDS[pos % DEFAULT_TEAM_COLOR_IDS.length];
  return PRESET_BY_ID.get(defaultId)!;
}
