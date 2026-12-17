import { normalizePlayerKey, type RosterEntry } from '../domain/rosterMatcher';
import type { StoredPlayer } from '../services/storage';

interface ParticipantListProps {
  players: readonly StoredPlayer[];
  roster: readonly RosterEntry[];
  onUpdatePlayer: (id: string, patch: Partial<Pick<StoredPlayer, 'name' | 'level'>>) => void;
  onRemovePlayer: (id: string) => void;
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
  onShortenNames,
  onClearAll,
  onAddFromRoster,
  onRemoveFromRoster,
  onClearRoster,
}: ParticipantListProps) {
  const activeKeys = new Set(players.map((p) => normalizePlayerKey(p.name)));
  const availableRoster = roster.filter(
    (entry) => !activeKeys.has(normalizePlayerKey(entry.name)),
  );
  const hasMultiWordNames = players.some(
    (p) => p.name.trim().split(/\s+/).length > 1,
  );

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
                    N{lvl}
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

      {availableRoster.length > 0 && (
        <div className="habituales-section" aria-label="Habituales disponibles">
          <div className="habituales-header">
            <span className="habituales-title">
              Habituales ({availableRoster.length}) — toca para sumar
            </span>
          </div>
          <div className="habituales-chips">
            {availableRoster.map((entry) => (
              <div key={entry.name} className="habitual-chip">
                <button
                  type="button"
                  className="habitual-chip-add"
                  aria-label={`Reutilizar a ${entry.name}`}
                  onClick={() => onAddFromRoster(entry)}
                >
                  + {entry.name} <span className="habitual-chip-lvl">N{entry.level}</span>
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
