import type { StoredPlayer } from '../services/storage';

interface ParticipantListProps {
  players: readonly StoredPlayer[];
  onUpdatePlayer: (id: string, patch: Partial<Pick<StoredPlayer, 'name' | 'level'>>) => void;
  onRemovePlayer: (id: string) => void;
  onShortenNames: () => void;
  onClearAll: () => void;
}

export function ParticipantList({
  players,
  onUpdatePlayer,
  onRemovePlayer,
  onShortenNames,
  onClearAll,
}: ParticipantListProps) {
  return (
    <section className="panel" aria-label="Lista de participantes">
      <div className="panel-header">
        <h2>Participantes ({players.length})</h2>
        {players.length > 0 && (
          <div className="panel-header-actions">
            <button type="button" className="btn btn-ghost" onClick={onShortenNames}>
              Solo 1er nombre
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClearAll}>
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
          {players.map((player) => (
            <li key={player.id} className="player-row">
              <input
                type="text"
                className="player-name-input"
                aria-label={`Nombre de ${player.name}`}
                value={player.name}
                onChange={(e) => onUpdatePlayer(player.id, { name: e.target.value })}
              />
              <select
                className="level-select compact"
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
    </section>
  );
}
