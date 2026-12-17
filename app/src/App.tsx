import { useEffect, useState } from 'react';
import { ParticipantInput, type DraftPlayer } from './components/ParticipantInput';
import { ParticipantList } from './components/ParticipantList';
import { TeamsResult } from './components/TeamsResult';
import { drawBalancedTeams, type TeamResult } from './domain/teamBalancer';
import { shortenToFirstNames } from './domain/textListParser';
import {
  loadPlayers,
  loadTeamCount,
  savePlayers,
  saveTeamCount,
  type StoredPlayer,
} from './services/storage';

function createPlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [players, setPlayers] = useState<StoredPlayer[]>(() => loadPlayers());
  const [teamCount, setTeamCount] = useState<number>(() => loadTeamCount(2));
  const [drawResult, setDrawResult] = useState<{
    teams: TeamResult[];
    maxLevelDiff: number;
  } | null>(null);
  const [drawError, setDrawError] = useState<string | null>(null);

  useEffect(() => {
    savePlayers(players);
  }, [players]);

  useEffect(() => {
    saveTeamCount(teamCount);
  }, [teamCount]);

  function handleAddPlayers(drafts: DraftPlayer[], mode: 'append' | 'replace') {
    const newItems: StoredPlayer[] = drafts.map((d) => ({
      id: createPlayerId(),
      name: d.name,
      level: d.level,
    }));
    setPlayers((prev) => (mode === 'replace' ? newItems : [...prev, ...newItems]));
    setDrawError(null);
  }

  function handleUpdatePlayer(
    id: string,
    patch: Partial<Pick<StoredPlayer, 'name' | 'level'>>,
  ) {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setDrawError(null);
  }

  function handleRemovePlayer(id: string) {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    setDrawError(null);
  }

  function handleClearAll() {
    setPlayers([]);
    setDrawResult(null);
    setDrawError(null);
  }

  function handleShortenNames() {
    setPlayers((prev) => {
      const shortened = shortenToFirstNames(prev.map((p) => p.name));
      return prev.map((p, idx) => ({ ...p, name: shortened[idx] }));
    });
    setDrawError(null);
  }

  function handleDraw() {
    const outcome = drawBalancedTeams({ players, teamCount });
    if (!outcome.ok) {
      setDrawError(outcome.error);
      return;
    }
    setDrawError(null);
    setDrawResult({ teams: outcome.teams, maxLevelDiff: outcome.maxLevelDiff });
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>RifaJusta</h1>
        <p className="app-subtitle">Sorteo equilibrado de equipos</p>
      </header>

      <ParticipantInput onAddPlayers={handleAddPlayers} />

      <ParticipantList
        players={players}
        onUpdatePlayer={handleUpdatePlayer}
        onRemovePlayer={handleRemovePlayer}
        onShortenNames={handleShortenNames}
        onClearAll={handleClearAll}
      />

      <section className="panel draw-controls" aria-label="Configuración del sorteo">
        <div className="team-count-row">
          <span className="team-count-label">Cantidad de equipos</span>
          <div className="stepper">
            <button
              type="button"
              className="btn-stepper"
              aria-label="Disminuir equipos"
              disabled={teamCount <= 2}
              onClick={() => setTeamCount((c) => Math.max(2, c - 1))}
            >
              −
            </button>
            <span className="stepper-value" aria-live="polite">
              {teamCount}
            </span>
            <button
              type="button"
              className="btn-stepper"
              aria-label="Aumentar equipos"
              onClick={() => setTeamCount((c) => c + 1)}
            >
              +
            </button>
          </div>
        </div>

        <button type="button" className="btn btn-primary btn-draw" onClick={handleDraw}>
          {drawResult ? 'Re-sortear equipos' : 'Sortear equipos'}
        </button>

        {drawError && (
          <p className="alert-error" role="alert">
            {drawError}
          </p>
        )}
      </section>

      {drawResult && (
        <TeamsResult teams={drawResult.teams} maxLevelDiff={drawResult.maxLevelDiff} />
      )}
    </main>
  );
}
