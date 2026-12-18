import { useState, type FormEvent } from 'react';
import {
  matchRosterLevel,
  normalizePlayerKey,
  type RosterEntry,
} from '../domain/rosterMatcher';
import type { StoredPlayer } from '../services/storage';
import type { DraftPlayer } from './ParticipantInput';

interface ParticipantListProps {
  players: readonly StoredPlayer[];
  roster: readonly RosterEntry[];
  onUpdatePlayer: (id: string, patch: Partial<Pick<StoredPlayer, 'name' | 'level'>>) => void;
  onRemovePlayer: (id: string) => void;
  onQuickAddPlayer: (draft: DraftPlayer) => { added: number; skippedDuplicates: number };
  onShortenNames: () => void;
  onClearAll: () => void;
  onAddFromRoster: (entry: RosterEntry) => void;
  onRemoveFromRoster: (name: string) => void;
  onClearRoster: () => void;
}

export function ParticipantList({
  players,
  roster,
  onUpdatePlayer,
  onRemovePlayer,
  onQuickAddPlayer,
  onShortenNames,
  onClearAll,
  onAddFromRoster,
  onRemoveFromRoster,
  onClearRoster,
}: ParticipantListProps) {
  const [quickName, setQuickName] = useState('');
  const [quickLevel, setQuickLevel] = useState(3);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [showAllHabituales, setShowAllHabituales] = useState(false);
  const [copiedList, setCopiedList] = useState(false);

  const activeKeys = new Set(players.map((p) => normalizePlayerKey(p.name)));
  const availableRoster = roster.filter(
    (entry) => !activeKeys.has(normalizePlayerKey(entry.name)),
  );
  const visibleHabituales = showAllHabituales
    ? availableRoster
    : availableRoster.slice(0, 6);
  const hasMultiWordNames = players.some(
    (p) => p.name.trim().split(/\s+/).length > 1,
  );

  function handleQuickNameChange(nextName: string) {
    setQuickName(nextName);
    setQuickError(null);
    const matched = matchRosterLevel(nextName, roster);
    if (matched !== null) {
      setQuickLevel(matched);
    }
  }

  function handleQuickSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) return;
    const res = onQuickAddPlayer({ name: trimmed, level: quickLevel });
    if (res.added === 0 && res.skippedDuplicates > 0) {
      setQuickError(`${trimmed} ya está en la lista (usa ej. ${trimmed} 2).`);
      return;
    }
    setQuickError(null);
    setQuickName('');
  }

  async function handleCopyNumberedList() {
    const text = players
      .map((player, index) => `${index + 1}. ${player.name.trim()}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedList(true);
      window.setTimeout(() => setCopiedList(false), 2000);
    } catch {
      setQuickError('No se pudo copiar al portapapeles en este navegador.');
    }
  }

  return (
    <section className="panel" aria-label="Lista de participantes">
      <div className="panel-header">
        <h2>Participantes ({players.length})</h2>
        {players.length > 0 && (
          <div className="panel-header-actions">
            {hasMultiWordNames && (
              <button
                type="button"
                className="btn btn-ghost btn-ghost-pill"
                onClick={onShortenNames}
              >
                Acortar a 1er nombre
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-ghost-pill"
              aria-label="Copiar texto de participantes"
              onClick={() => void handleCopyNumberedList()}
            >
              {copiedList ? 'Copiado' : 'Copiar texto'}
            </button>
            <button type="button" className="btn btn-ghost btn-ghost-danger" onClick={onClearAll}>
              Limpiar lista
            </button>
          </div>
        )}
      </div>

      {players.length === 0 ? (
        <p className="empty-state">
          Aún no hay participantes. Agrega nombres o pega una lista para comenzar.
        </p>
      ) : (
        <ul className="player-list">
          {players.map((player, index) => (
            <li key={player.id} className="player-row">
              <span className="player-row-num" aria-hidden="true">
                {index + 1}
              </span>
              <input
                type="text"
                className="player-name-input"
                aria-label={`Nombre de ${player.name}`}
                value={player.name}
                onChange={(e) => onUpdatePlayer(player.id, { name: e.target.value })}
              />
              <select
                className={`level-select compact level-${player.level}`}
                aria-label={`Nivel de ${player.name}`}
                value={player.level}
                onChange={(e) => onUpdatePlayer(player.id, { level: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    ★{lvl}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-icon"
                aria-label={`Eliminar a ${player.name}`}
                onClick={() => onRemovePlayer(player.id)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {players.length > 0 && (
        <form className="quick-add-form" onSubmit={handleQuickSubmit}>
          <input
            type="text"
            className="text-input quick-add-input"
            placeholder="+ Agregar otro jugador..."
            aria-label="Agregar otro jugador"
            value={quickName}
            onChange={(e) => handleQuickNameChange(e.target.value)}
          />
          <select
            className={`level-select compact level-${quickLevel}`}
            aria-label="Nivel para nuevo jugador rápido"
            value={quickLevel}
            onChange={(e) => setQuickLevel(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5].map((lvl) => (
              <option key={lvl} value={lvl}>
                ★{lvl}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-secondary quick-add-btn">
            Sumar
          </button>
        </form>
      )}
      {quickError && (
        <p className="alert-error" role="alert">
          {quickError}
        </p>
      )}

      {availableRoster.length > 0 && (
        <div className="habituales-section" aria-label="Habituales disponibles">
          <div className="habituales-header">
            <span className="habituales-title">
              Habituales ({availableRoster.length}) — toca para sumar
            </span>
          </div>
          <div className="habituales-chips">
            {visibleHabituales.map((entry) => (
              <div key={entry.name} className="habitual-chip">
                <button
                  type="button"
                  className="habitual-chip-add"
                  aria-label={`Reutilizar a ${entry.name}`}
                  onClick={() => onAddFromRoster(entry)}
                >
                  + {entry.name} <span className="habitual-chip-lvl">★{entry.level}</span>
                </button>
                <button
                  type="button"
                  className="habitual-chip-del"
                  aria-label={`Olvidar a ${entry.name}`}
                  onClick={() => onRemoveFromRoster(entry.name)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          {availableRoster.length > 6 && (
            <button
              type="button"
              className="btn-habituales-toggle"
              onClick={() => setShowAllHabituales((v) => !v)}
            >
              {showAllHabituales
                ? 'Mostrar menos'
                : `Ver todos (${availableRoster.length})`}
            </button>
          )}
        </div>
      )}

      {roster.length > 0 && (
        <div className="roster-footer">
          <button
            type="button"
            className="btn-roster-clear"
            onClick={onClearRoster}
          >
            Olvidar historial de niveles ({roster.length})
          </button>
        </div>
      )}
    </section>
  );
}
