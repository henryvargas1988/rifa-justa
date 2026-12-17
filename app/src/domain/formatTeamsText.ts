import type { TeamResult } from './teamBalancer';

/**
 * Formatea los equipos sorteados en texto plano listo para compartir por WhatsApp u otra app.
 */
export function formatTeamsText(teams: readonly TeamResult[]): string {
  return teams
    .map((team) => {
      const header = `EQUIPO ${team.index} (Nivel ${team.totalLevel} · Prom ${team.averageLevel})`;
      const lines = team.players.map((player) => `- ${player.name}`);
      return [header, ...lines].join('\n');
    })
    .join('\n\n');
}
