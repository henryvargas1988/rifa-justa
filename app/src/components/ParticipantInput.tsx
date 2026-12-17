import { useState, type FormEvent } from 'react';
import { parseParticipantsText } from '../domain/textListParser';

export interface DraftPlayer {
  name: string;
  level: number;
}

interface ParticipantInputProps {
  onAddPlayers: (players: DraftPlayer[], mode: 'append' | 'replace') => void;
}

type InputMode = 'single' | 'paste';

export function ParticipantInput({ onAddPlayers }: ParticipantInputProps) {
  const [mode, setMode] = useState<InputMode>('single');
  const [name, setName] = useState('');
  const [level, setLevel] = useState(3);
  const [pasteText, setPasteText] = useState('');
  const [defaultLevel, setDefaultLevel] = useState(3);
  const [error, setError] = useState<string | null>(null);

  function handleSingleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Escribe el nombre del participante antes de agregar.');
      return;
    }
    setError(null);
    onAddPlayers([{ name: trimmed, level }], 'append');
    setName('');
  }

  function handlePasteImport(importMode: 'append' | 'replace') {
    const parsed = parseParticipantsText(pasteText, { defaultLevel });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onAddPlayers(parsed.players, importMode);
    setPasteText('');
  }

  return (
    <section className="panel" aria-label="Agregar participantes">
      <div className="tabs" role="tablist" aria-label="Modo de entrada">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'single'}
          className={`tab-btn ${mode === 'single' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('single');
            setError(null);
          }}
        >
          Agregar uno
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'paste'}
          className={`tab-btn ${mode === 'paste' ? 'is-active' : ''}`}
          onClick={() => {
            setMode('paste');
            setError(null);
          }}
        >
          Pegar lista
        </button>
      </div>

      {mode === 'single' ? (
        <form className="single-form" onSubmit={handleSingleSubmit}>
          <input
            type="text"
            className="text-input"
            placeholder="Nombre del jugador"
            aria-label="Nombre del jugador"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <select
            className="level-select"
            aria-label="Nivel del jugador"
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5].map((lvl) => (
              <option key={lvl} value={lvl}>
                Nivel {lvl}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary">
            Agregar
          </button>
        </form>
      ) : (
        <div className="paste-form">
          <textarea
            className="paste-textarea"
            rows={5}
            placeholder="Pega la lista de WhatsApp, nombres por línea o separados por coma..."
            aria-label="Texto de lista de participantes"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
          />
          <div className="paste-actions">
            <label className="inline-label">
              <span>Nivel por defecto:</span>
              <select
                className="level-select"
                aria-label="Nivel por defecto para la lista"
                value={defaultLevel}
                onChange={(e) => setDefaultLevel(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
            <div className="paste-buttons">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handlePasteImport('append')}
              >
                Sumar a la lista
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handlePasteImport('replace')}
              >
                Importar lista
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
