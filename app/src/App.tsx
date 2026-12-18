import { useEffect, useState } from 'react';
import { ParticipantInput, type DraftPlayer } from './components/ParticipantInput';
import { ParticipantList } from './components/ParticipantList';
import { TeamsResult } from './components/TeamsResult';
import { normalizePlayerKey, type RosterEntry } from './domain/rosterMatcher';
import { generateDrawOptions, type DrawOption } from './domain/teamBalancer';
import { shortenToFirstNames } from './domain/textListParser';
import {
  loadDrawOptions,
  loadOptionCount,
  loadPlayers,
  loadRoster,
  loadTeamColors,
  loadTeamCount,
  saveDrawOptions,
  saveOptionCount,
  savePlayers,
  saveRoster,
  saveTeamColors,
  saveTeamCount,
  upsertRosterEntries,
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
  const [roster, setRoster] = useState<RosterEntry[]>(() => loadRoster());
  const [teamColors, setTeamColors] = useState<string[]>(() => loadTeamColors());
  const [teamCount, setTeamCount] = useState<number>(() => loadTeamCount(2));
  const [optionCount, setOptionCount] = useState<number>(() => loadOptionCount(1));
  const [drawOptions, setDrawOptions] = useState<DrawOption[] | null>(() => loadDrawOptions());
  const [drawError, setDrawError] = useState<string | null>(null);

  useEffect(() => {
    savePlayers(players);
  }, [players]);

  useEffect(() => {
    saveRoster(roster);
  }, [roster]);

  useEffect(() => {
    saveTeamCount(teamCount);
  }, [teamCount]);

  useEffect(() => {
    saveOptionCount(optionCount);
  }, [optionCount]);

  useEffect(() => {
    saveTeamColors(teamColors);
  }, [teamColors]);

  useEffect(() => {
    saveDrawOptions(drawOptions);
  }, [drawOptions]);

  function handleAddPlayers(
    drafts: DraftPlayer[],
    mode: 'append' | 'replace',
  ): { added: number; skippedDuplicates: number } {
    if (mode === 'replace') {
      const newItems: StoredPlayer[] = drafts.map((d) => ({
        id: createPlayerId(),
        name: d.name,
        level: d.level,
      }));
      setPlayers(newItems);
      setRoster((prev) => upsertRosterEntries(prev, newItems));
      setDrawOptions(null);
      setDrawError(null);
      return { added: newItems.length, skippedDuplicates: 0 };
    }

    const seen = new Set(players.map((p) => normalizePlayerKey(p.name)));
    const uniqueDrafts: DraftPlayer[] = [];
    let skippedDuplicates = 0;

    for (const draft of drafts) {
      const key = normalizePlayerKey(draft.name);
      if (seen.has(key)) {
        skippedDuplicates += 1;
        continue;
      }
      seen.add(key);
      uniqueDrafts.push(draft);
    }

    const newItems: StoredPlayer[] = uniqueDrafts.map((d) => ({
      id: createPlayerId(),
      name: d.name,
      level: d.level,
    }));

    if (newItems.length > 0) {
      setPlayers((prev) => [...prev, ...newItems]);
      setRoster((prev) => upsertRosterEntries(prev, newItems));
    }
    setDrawError(null);
    return { added: newItems.length, skippedDuplicates };
  }

  function handleUpdatePlayer(
    id: string,
    patch: Partial<Pick<StoredPlayer, 'name' | 'level'>>,
  ) {
    setPlayers((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch } : p));
      const updated = next.find((p) => p.id === id);
      if (updated && updated.name.trim()) {
        setRoster((prevRoster) => upsertRosterEntries(prevRoster, [updated]));
      }
      return next;
    });
    setDrawError(null);
  }

  function handleRemovePlayer(id: string) {
    setPlayers((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) {
        setDrawOptions(null);
      }
      return next;
    });
    setDrawError(null);
  }

  function handleClearAll() {
    setPlayers([]);
    setDrawOptions(null);
    setDrawError(null);
  }

  function handleShortenNames() {
    setPlayers((prev) => {
      const shortened = shortenToFirstNames(prev.map((p) => p.name));
      return prev.map((p, idx) => ({ ...p, name: shortened[idx] }));
    });
    setDrawError(null);
  }

  function handleAddFromRoster(entry: RosterEntry) {
    setPlayers((prev) => [
      ...prev,
      { id: createPlayerId(), name: entry.name, level: entry.level },
    ]);
    setDrawError(null);
  }

  function handleRemoveFromRoster(name: string) {
    const targetKey = normalizePlayerKey(name);
    setRoster((prev) => prev.filter((e) => normalizePlayerKey(e.name) !== targetKey));
  }

  function handleClearRoster() {
    setRoster([]);
  }

  function handleChangeTeamColor(teamIndex: number, colorId: string) {
    setTeamColors((prev) => {
      const next = [...prev];
      next[teamIndex - 1] = colorId;
      return next;
    });
  }

  function handleResetTeamColors() {
    setTeamColors([]);
  }

  function handleDraw() {
    const outcome = generateDrawOptions({ players, teamCount, optionCount });
    if (!outcome.ok) {
      setDrawError(outcome.error);
      return;
    }
    setDrawError(null);
    setDrawOptions(outcome.options);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>RifaJusta</h1>
        <p className="app-subtitle">Sorteo equilibrado de equipos</p>
      </header>

      <div className="app-workspace">
        <div className="app-column-main">
          <ParticipantInput
            roster={roster}
            participantCount={players.length}
            onAddPlayers={handleAddPlayers}
          />

          <ParticipantList
            players={players}
            roster={roster}
            onUpdatePlayer={handleUpdatePlayer}
            onRemovePlayer={handleRemovePlayer}
            onQuickAddPlayer={(draft) => handleAddPlayers([draft], 'append')}
            onShortenNames={handleShortenNames}
            onClearAll={handleClearAll}
            onAddFromRoster={handleAddFromRoster}
            onRemoveFromRoster={handleRemoveFromRoster}
            onClearRoster={handleClearRoster}
          />
        </div>

        <div className="app-column-side">
          <section className="panel draw-controls" aria-label="Configuración del sorteo">
        <div className="draw-steppers">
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

        <div className="team-count-row">
          <span className="team-count-label">Opciones a generar</span>
          <div className="stepper">
            <button
              type="button"
              className="btn-stepper"
              aria-label="Disminuir opciones"
              disabled={optionCount <= 1}
              onClick={() => setOptionCount((o) => Math.max(1, o - 1))}
            >
              −
            </button>
            <span className="stepper-value" aria-live="polite">
              {optionCount}
            </span>
            <button
              type="button"
              className="btn-stepper"
              aria-label="Aumentar opciones"
              onClick={() => setOptionCount((o) => Math.min(5, o + 1))}
            >
              +
            </button>
          </div>
        </div>
        </div>

        <button
          type="button"
          className={`btn btn-primary btn-draw ${players.length < teamCount ? 'is-muted' : ''}`}
          onClick={handleDraw}
        >
          {drawOptions ? 'Re-sortear equipos' : 'Sortear equipos'}
        </button>

        {drawError && (
          <p className="alert-error" role="alert">
            {drawError}
          </p>
        )}
      </section>

          {drawOptions ? (
            <TeamsResult
              options={drawOptions}
              teamColors={teamColors}
              onChangeTeamColor={handleChangeTeamColor}
              onResetTeamColors={handleResetTeamColors}
            />
          ) : (
            <section className="panel results-placeholder" aria-label="Vista previa del sorteo">
              {players.length === 0 ? (
                <p className="empty-state">
                  Aquí aparecerán los equipos sorteados y las opciones para exportar o compartir
                  imagen.
                </p>
              ) : (
                <>
                  <p className="results-placeholder-summary">
                    <strong>{players.length}</strong>{' '}
                    {players.length === 1 ? 'participante listo' : 'participantes listos'} · Nivel
                    promedio{' '}
                    <strong>
                      {(
                        players.reduce((sum, p) => sum + p.level, 0) / players.length
                      ).toFixed(1)}
                    </strong>
                  </p>
                  <p className="empty-state">
                    Pulsa <strong>Sortear equipos</strong> para generar {optionCount}{' '}
                    {optionCount === 1 ? 'opción equilibrada' : 'opciones equilibradas'} en{' '}
                    {teamCount} equipos y exportar la imagen.
                  </p>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
