import { useState, type ChangeEvent, type FormEvent } from 'react';
import { parseParticipantsText, shortenToFirstNames } from '../domain/textListParser';
import { extractTextFromImage, type OcrProgress } from '../services/ocr';

export interface DraftPlayer {
  name: string;
  level: number;
}

interface ParticipantInputProps {
  onAddPlayers: (players: DraftPlayer[], mode: 'append' | 'replace') => void;
}

type InputMode = 'single' | 'paste' | 'photo';

export function ParticipantInput({ onAddPlayers }: ParticipantInputProps) {
  const [mode, setMode] = useState<InputMode>('single');
  const [name, setName] = useState('');
  const [level, setLevel] = useState(3);
  const [pasteText, setPasteText] = useState('');
  const [defaultLevel, setDefaultLevel] = useState(3);
  const [firstNameOnly, setFirstNameOnly] = useState(true);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrPreviewText, setOcrPreviewText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function switchMode(nextMode: InputMode) {
    setMode(nextMode);
    setError(null);
  }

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

  function handleTextImport(rawText: string, importMode: 'append' | 'replace', fromOcr: boolean) {
    const parsed = parseParticipantsText(rawText, { defaultLevel });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const finalPlayers = firstNameOnly
      ? (() => {
          const shortNames = shortenToFirstNames(parsed.players.map((p) => p.name));
          return parsed.players.map((p, idx) => ({ ...p, name: shortNames[idx] }));
        })()
      : parsed.players;

    setError(null);
    onAddPlayers(finalPlayers, importMode);
    if (fromOcr) {
      setOcrPreviewText(null);
      setOcrProgress(null);
    } else {
      setPasteText('');
    }
  }

  async function handleImageSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setOcrPreviewText(null);
    setOcrBusy(true);
    setOcrProgress({ status: 'Iniciando OCR local…', progress: 0 });

    const ocrResult = await extractTextFromImage(file, (prog) => {
      setOcrProgress(prog);
    });

    setOcrBusy(false);

    if (!ocrResult.ok) {
      setOcrProgress(null);
      setError(ocrResult.error);
      return;
    }

    const parsed = parseParticipantsText(ocrResult.text, { defaultLevel });
    if (!parsed.ok) {
      setOcrProgress(null);
      setError('No se reconocieron nombres válidos en la imagen. Prueba con una foto más clara.');
      return;
    }

    const shortNames = firstNameOnly
      ? shortenToFirstNames(parsed.players.map((p) => p.name))
      : parsed.players.map((p) => p.name);

    const formattedPreview = parsed.players
      .map((p, idx) =>
        p.level === defaultLevel ? shortNames[idx] : `${shortNames[idx]} (${p.level})`,
      )
      .join('\n');
    setOcrPreviewText(formattedPreview);
  }

  return (
    <section className="panel" aria-label="Agregar participantes">
      <div className="tabs tabs-three" role="tablist" aria-label="Modo de entrada">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'single'}
          className={`tab-btn ${mode === 'single' ? 'is-active' : ''}`}
          onClick={() => switchMode('single')}
        >
          Agregar uno
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'paste'}
          className={`tab-btn ${mode === 'paste' ? 'is-active' : ''}`}
          onClick={() => switchMode('paste')}
        >
          Pegar lista
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'photo'}
          className={`tab-btn ${mode === 'photo' ? 'is-active' : ''}`}
          onClick={() => switchMode('photo')}
        >
          Desde foto
        </button>
      </div>

      {mode === 'single' && (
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
      )}

      {mode === 'paste' && (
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
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={firstNameOnly}
                onChange={(e) => setFirstNameOnly(e.target.checked)}
              />
              <span>Solo primer nombre</span>
            </label>
            <div className="paste-buttons">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleTextImport(pasteText, 'append', false)}
              >
                Sumar a la lista
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleTextImport(pasteText, 'replace', false)}
              >
                Importar lista
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 'photo' && (
        <div className="photo-form">
          <label className="file-upload-box">
            <span>{ocrBusy ? 'Procesando imagen…' : 'Elegir imagen o tomar foto'}</span>
            <input
              type="file"
              accept="image/*"
              aria-label="Seleccionar imagen o tomar foto"
              disabled={ocrBusy}
              onChange={handleImageSelected}
            />
          </label>
          <p className="ocr-hint">
            Procesamiento 100% local en tu teléfono. Ideal para capturas de WhatsApp o listas claras.
          </p>
          <label className="inline-checkbox">
            <input
              type="checkbox"
              checked={firstNameOnly}
              onChange={(e) => setFirstNameOnly(e.target.checked)}
            />
            <span>Solo primer nombre</span>
          </label>

          {ocrBusy && ocrProgress && (
            <div className="ocr-progress" role="status" aria-live="polite">
              <div className="ocr-progress-label">
                <span>{ocrProgress.status}</span>
                <span>{ocrProgress.progress}%</span>
              </div>
              <progress max={100} value={ocrProgress.progress} />
            </div>
          )}

          {ocrPreviewText !== null && !ocrBusy && (
            <div className="ocr-preview">
              <label className="ocr-preview-title" htmlFor="ocr-preview-textarea">
                Revisa y corrige los nombres detectados antes de importar:
              </label>
              <textarea
                id="ocr-preview-textarea"
                className="paste-textarea"
                rows={5}
                aria-label="Vista previa editable de nombres reconocidos"
                value={ocrPreviewText}
                onChange={(e) => setOcrPreviewText(e.target.value)}
              />
              <div className="paste-buttons">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleTextImport(ocrPreviewText, 'append', true)}
                >
                  Sumar a la lista
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleTextImport(ocrPreviewText, 'replace', true)}
                >
                  Confirmar e importar
                </button>
              </div>
            </div>
          )}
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
