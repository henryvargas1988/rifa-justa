import type { RosterEntry } from '../domain/rosterMatcher';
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
  return (
    <section className="panel" aria-label="Lista de participantes">
      <div className="panel-header">
        <h2>Participantes ({players.length})</h2>
        {players.length > 0 && (
          <div className="panel-header-actions">
            <button type="button" className="btn btn-ghost btn-ghost-pill" onClick={onShortenNames}>
              Solo 1er nombre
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
              <div className="player-row-main">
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
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Eliminar a ${player.name}`}
                  onClick={() => onRemovePlayer(player.id)}
                >
                  ✕
                </button>
              </div>
              <div
                className="player-level-pills"
                role="group"
                aria-label={`Nivel de ${player.name}`}
              >
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`level-pill level-${lvl} ${player.level === lvl ? 'is-active' : ''}`}
                    aria-label={`Nivel ${lvl} para ${player.name}`}
                    aria-pressed={player.level === lvl}
                    onClick={() => onUpdatePlayer(player.id, { level: lvl })}
                  >
                    N{lvl}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      {roster.length > 0 && (
        <details className="roster-drawer">
          <summary>Jugadores guardados ({roster.length})</summary>
          <div className="roster-body">
            <ul className="roster-list">
              {roster.map((entry) => (
                <li key={entry.name} className="roster-row">
                  <span className="roster-name">
                    {entry.name} <small className="roster-lvl">N{entry.level}</small>
                  </span>
                  <div className="roster-actions">
                    <button
                      type="button"
                      className="btn-roster-add"
                      aria-label={`Reutilizar a ${entry.name}`}
                      onClick={() => onAddFromRoster(entry)}
                    >
                      + Agregar
                    </button>
                    <button
                      type="button"
                      className="btn-roster-del"
                      aria-label={`Olvidar a ${entry.name}`}
                      onClick={() => onRemoveFromRoster(entry.name)}
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn-ghost" onClick={onClearRoster}>
              Limpiar catálogo guardado
            </button>
          </div>
        </details>
      )}
    </section>
  );
}
