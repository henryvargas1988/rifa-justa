import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  applyRosterLevels,
  matchRosterLevel,
  type RosterEntry,
} from '../domain/rosterMatcher';
import { parseParticipantsDetailed, shortenToFirstNames } from '../domain/textListParser';
import {
  extractImageFromDataTransfer,
  extractTextFromImage,
  readImageFromClipboard,
  type OcrProgress,
  type OcrProvider,
} from '../services/ocr';
import { NumberedTextarea } from './NumberedTextarea';

export interface DraftPlayer {
  name: string;
  level: number;
}

interface ParticipantInputProps {
  roster: readonly RosterEntry[];
  onAddPlayers: (players: DraftPlayer[], mode: 'append' | 'replace') => void;
}

type InputMode = 'single' | 'paste' | 'photo';

export function ParticipantInput({ roster, onAddPlayers }: ParticipantInputProps) {
  const [mode, setMode] = useState<InputMode>('single');
  const [name, setName] = useState('');
  const [level, setLevel] = useState(3);
  const [pasteText, setPasteText] = useState('');
  const [defaultLevel, setDefaultLevel] = useState(3);
  const [firstNameOnly, setFirstNameOnly] = useState(true);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrPreviewText, setOcrPreviewText] = useState<string | null>(null);
  const [ocrProvider, setOcrProvider] = useState<OcrProvider | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function switchMode(nextMode: InputMode) {
    setMode(nextMode);
    setError(null);
    setInfoMessage(null);
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    const matched = matchRosterLevel(nextName, roster);
    if (matched !== null) {
      setLevel(matched);
    }
  }

  function handleSingleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Escribe el nombre del participante antes de agregar.');
      return;
    }
    setError(null);
    setInfoMessage(null);
    onAddPlayers([{ name: trimmed, level }], 'append');
    setName('');
  }

  function handleTextImport(rawText: string, importMode: 'append' | 'replace', fromOcr: boolean) {
    const parsed = parseParticipantsDetailed(rawText, { defaultLevel });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    const withShortNames = firstNameOnly
      ? (() => {
          const shortNames = shortenToFirstNames(parsed.players.map((p) => p.name));
          return parsed.players.map((p, idx) => ({ ...p, name: shortNames[idx] }));
        })()
      : parsed.players;

    const resolved = applyRosterLevels(withShortNames, roster);
    const matchedCount = resolved.filter((p) => p.matchedFromRoster).length;

    setError(null);
    setInfoMessage(
      matchedCount > 0
        ? `Se autocompletó el nivel de ${matchedCount} ${matchedCount === 1 ? 'jugador guardado' : 'jugadores guardados'}.`
        : null,
    );
    onAddPlayers(
      resolved.map(({ name: n, level: l }) => ({ name: n, level: l })),
      importMode,
    );
    if (fromOcr) {
      setOcrPreviewText(null);
      setOcrProgress(null);
    } else {
      setPasteText('');
    }
  }

  const processImageFile = useCallback(
    async (file: File) => {
      setError(null);
      setInfoMessage(null);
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

      const parsed = parseParticipantsDetailed(ocrResult.text, { defaultLevel });
      if (!parsed.ok) {
        setOcrProgress(null);
        setError('No se reconocieron nombres válidos en la imagen. Prueba con una foto más clara.');
        return;
      }

      const shortNames = firstNameOnly
        ? shortenToFirstNames(parsed.players.map((p) => p.name))
        : parsed.players.map((p) => p.name);

      const withRoster = applyRosterLevels(
        parsed.players.map((p, idx) => ({ ...p, name: shortNames[idx] })),
        roster,
      );

      const formattedPreview = withRoster
        .map((p) => (p.level === defaultLevel ? p.name : `${p.name} (${p.level})`))
        .join('\n');
      setOcrProvider(ocrResult.provider ?? null);
      setOcrPreviewText(formattedPreview);
    },
    [defaultLevel, firstNameOnly, roster],
  );

  useEffect(() => {
    if (mode !== 'photo') return;

    function handleWindowPaste(event: globalThis.ClipboardEvent) {
      if (ocrBusy) return;
      const imageFile = extractImageFromDataTransfer(event.clipboardData);
      if (imageFile) {
        event.preventDefault();
        void processImageFile(imageFile);
      }
    }

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [mode, ocrBusy, processImageFile]);

  async function handleImageSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await processImageFile(file);
  }

  async function handlePasteButtonClick() {
    if (ocrBusy) return;
    setError(null);
    const clip = await readImageFromClipboard();
    if (!clip.ok) {
      setError(clip.error);
      return;
    }
    await processImageFile(clip.file);
  }

  function handlePasteTextarea(event: ClipboardEvent<HTMLTextAreaElement>) {
    const imageFile = extractImageFromDataTransfer(event.clipboardData);
    if (imageFile) {
      event.preventDefault();
      setMode('photo');
      void processImageFile(imageFile);
    }
  }

  function handlePasteZone(event: ClipboardEvent<HTMLDivElement>) {
    if (ocrBusy) return;
    const imageFile = extractImageFromDataTransfer(event.clipboardData);
    if (imageFile) {
      event.preventDefault();
      event.currentTarget.textContent = '';
      void processImageFile(imageFile);
      return;
    }

    // Respaldo para iOS WebKit: si el navegador inserta un <img> dentro del contentEditable
    const target = event.currentTarget;
    window.setTimeout(async () => {
      const img = target.querySelector('img');
      const src = img?.getAttribute('src');
      target.innerHTML = '';
      if (!src) return;
      try {
        const res = await fetch(src);
        const blob = await res.blob();
        const type = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/png';
        await processImageFile(new File([blob], 'portapapeles.png', { type }));
      } catch {
        setError('No se pudo leer la imagen pegada. Intenta elegirla desde la galería.');
      }
    }, 50);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (ocrBusy) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processImageFile(file);
    }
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
            onChange={(e) => handleNameChange(e.target.value)}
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
          <NumberedTextarea
            rows={5}
            placeholder="Pega la lista de WhatsApp, nombres por línea o separados por coma..."
            ariaLabel="Texto de lista de participantes"
            value={pasteText}
            onChange={setPasteText}
            onPaste={handlePasteTextarea}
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
          <div className="photo-actions-row">
            <label
              className={`file-upload-box ${isDragging ? 'is-dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <span>
                {ocrBusy
                  ? 'Procesando imagen…'
                  : 'Elegir imagen, tomar foto o arrastrar aquí'}
              </span>
              <input
                type="file"
                accept="image/*"
                aria-label="Seleccionar imagen o tomar foto"
                disabled={ocrBusy}
                onChange={handleImageSelected}
              />
            </label>
            <div className="photo-paste-row">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={ocrBusy}
                onClick={handlePasteButtonClick}
              >
                Pegar imagen
              </button>
              <div
                contentEditable={!ocrBusy}
                suppressContentEditableWarning
                inputMode="none"
                role="textbox"
                aria-label="Mantén presionado aquí para pegar imagen en iPhone"
                data-placeholder="iPhone: mantén → Pegar"
                className="paste-image-zone"
                onPaste={handlePasteZone}
              />
            </div>
          </div>
          <p className="ocr-hint">
            Tip: también puedes usar Cmd+V / Ctrl+V directo en esta pantalla.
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
              {ocrProvider && (
                <p className="ocr-hint">
                  Motor usado:{' '}
                  {ocrProvider === 'gemini'
                    ? 'Gemini Vision'
                    : ocrProvider === 'workers-ai'
                      ? 'Cloudflare Workers AI'
                      : 'OCR local (Tesseract)'}
                </p>
              )}
              <NumberedTextarea
                id="ocr-preview-textarea"
                rows={5}
                ariaLabel="Vista previa editable de nombres reconocidos"
                value={ocrPreviewText}
                onChange={setOcrPreviewText}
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

      {infoMessage && (
        <p className="status-ok" role="status">
          {infoMessage}
        </p>
      )}

      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
