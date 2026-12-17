import type { DrawOption } from './teamBalancer';

/**
 * Formatea una o varias opciones de equipos en texto plano para compartir,
 * omitiendo niveles individuales y promedios para evitar polémicas.
 */
export function formatOptionsText(options: readonly DrawOption[]): string {
  const showOptionHeader = options.length > 1;
  return options
    .map((opt) => {
      const teamsBlock = opt.teams
        .map((team) => {
          const header = `EQUIPO ${team.index}`;
          const lines = team.players.map((player) => `- ${player.name}`);
          return [header, ...lines].join('\n');
        })
        .join('\n\n');

      return showOptionHeader ? `OPCIÓN ${opt.optionIndex}\n${teamsBlock}` : teamsBlock;
    })
    .join('\n\n──────────\n\n');
}
