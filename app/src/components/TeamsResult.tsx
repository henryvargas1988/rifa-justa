import { useState } from 'react';
import { formatTeamsText } from '../domain/formatTeamsText';
import type { TeamResult } from '../domain/teamBalancer';

interface TeamsResultProps {
  teams: readonly TeamResult[];
  maxLevelDiff: number;
}

export function TeamsResult({ teams, maxLevelDiff }: TeamsResultProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [copyError, setCopyError] = useState<string | null>(null);

  async function handleCopy() {
    const text = formatTeamsText(teams);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Portapapeles no disponible');
      }
      await navigator.clipboard.writeText(text);
      setCopyError(null);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyError('No se pudo copiar al portapapeles en este navegador.');
    }
  }

  return (
    <section className="panel result-panel" aria-label="Equipos sorteados">
      <div className="panel-header">
        <div>
          <h2>Resultado del sorteo</h2>
          <p className="balance-caption">
            Diferencia máxima de nivel: <strong>{maxLevelDiff}</strong>
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleCopy}>
          {copyStatus === 'copied' ? '¡Copiado!' : 'Copiar texto'}
        </button>
      </div>

      {copyError && (
        <p className="alert-error" role="alert">
          {copyError}
        </p>
      )}

      <div className={`teams-grid ${teams.length === 2 ? 'is-two-teams' : ''}`}>
        {teams.map((team) => {
          const isLight = team.index % 2 === 0;
          return (
            <article
              key={team.index}
              className={`team-card ${isLight ? 'team-light' : 'team-dark'}`}
            >
              <header className="team-card-header">
                <h3>EQUIPO {team.index}</h3>
                <span className="team-stats">
                  Nivel {team.totalLevel} · Prom {team.averageLevel}
                </span>
              </header>
              <ul className="team-players">
                {team.players.map((player, idx) => (
                  <li key={`${player.id ?? player.name}-${idx}`} className="team-player-pill">
                    <span>{player.name}</span>
                    <span className="pill-level">N{player.level}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
