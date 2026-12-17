import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { mergeAndSortOcrBatches, type OcrTimedEntry } from '../domain/ocrEntries';
import {
  applyRosterLevels,
  matchRosterLevel,
  type RosterEntry,
} from '../domain/rosterMatcher';
import { parseParticipantsDetailed, shortenToFirstNames } from '../domain/textListParser';
import {
  extractImageFromDataTransfer,
  extractImagesFromDataTransfer,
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
  participantCount: number;
  onAddPlayers: (
    players: DraftPlayer[],
    mode: 'append' | 'replace',
  ) => { added: number; skippedDuplicates: number };
}

type InputMode = 'single' | 'paste' | 'photo';

const INPUT_MODE_STORAGE_KEY = 'rifa-justa:input-mode';

function loadSavedInputMode(): InputMode {
  try {
    const saved = localStorage.getItem(INPUT_MODE_STORAGE_KEY);
    if (saved === 'single' || saved === 'paste' || saved === 'photo') {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'single';
}

function detectTouchDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
}

export function ParticipantInput({
  roster,
  participantCount,
  onAddPlayers,
}: ParticipantInputProps) {
  const [mode, setMode] = useState<InputMode>(() => loadSavedInputMode());
  const isTouchDevice = detectTouchDevice();
  const [name, setName] = useState('');
  const [level, setLevel] = useState(3);
  const [pasteText, setPasteText] = useState('');
  const [defaultLevel, setDefaultLevel] = useState(3);
  const firstNameOnly = true;
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrPreviewText, setOcrPreviewText] = useState<string | null>(null);
  const [ocrBatches, setOcrBatches] = useState<OcrTimedEntry[][]>([]);
  const [ocrProvider, setOcrProvider] = useState<OcrProvider | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function switchMode(nextMode: InputMode) {
    setMode(nextMode);
    try {
      localStorage.setItem(INPUT_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors
    }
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
    const result = onAddPlayers([{ name: trimmed, level }], 'append');
    if (result.added === 0 && result.skippedDuplicates > 0) {
      setInfoMessage(null);
      setError(
        `${trimmed} ya está en la lista. Si es otra persona, agrégale un distintivo (ej. ${trimmed} 2).`,
      );
      return;
    }
    setError(null);
    setInfoMessage(null);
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

    const result = onAddPlayers(
      resolved.map(({ name: n, level: l }) => ({ name: n, level: l })),
      importMode,
    );

    setError(null);
    if (importMode === 'append' && result.skippedDuplicates > 0) {
      setInfoMessage(
        result.added === 0
          ? `No se agregó nadie: los ${result.skippedDuplicates} nombres ya estaban en la lista.`
          : `Se sumaron ${result.added} ${result.added === 1 ? 'jugador' : 'jugadores'} (${result.skippedDuplicates} ya estaban en la lista).`,
      );
    } else {
      setInfoMessage(
        matchedCount > 0
          ? `Se autocompletó el nivel de ${matchedCount} ${matchedCount === 1 ? 'jugador guardado' : 'jugadores guardados'}.`
          : null,
      );
    }
    if (fromOcr) {
      setOcrPreviewText(null);
      setOcrBatches([]);
      setOcrProgress(null);
    } else {
      setPasteText('');
    }
  }

  const processImageFiles = useCallback(
    async (files: File[], appendToCurrent = false) => {
      if (files.length === 0) return;
      setError(null);
      setInfoMessage(null);
      if (!appendToCurrent) {
        setOcrPreviewText(null);
        setOcrBatches([]);
      }
      setOcrBusy(true);
      setOcrProgress({
        status:
          files.length > 1
            ? `Procesando ${files.length} imágenes…`
            : 'Iniciando OCR local…',
        progress: 0,
      });

      const accumulatedBatches: OcrTimedEntry[][] = appendToCurrent ? [...ocrBatches] : [];
      let lastProvider: OcrProvider | null = ocrProvider;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ocrResult = await extractTextFromImage(file, (prog) => {
          const overall = Math.round(((i + prog.progress / 100) / files.length) * 100);
          setOcrProgress({
            status:
              files.length > 1
                ? `Imagen ${i + 1}/${files.length}: ${prog.status}`
                : prog.status,
            progress: overall,
          });
        });

        if (!ocrResult.ok) {
          setOcrBusy(false);
          setOcrProgress(null);
          setError(ocrResult.error);
          return;
        }

        lastProvider = ocrResult.provider ?? lastProvider;

        let incomingEntries: OcrTimedEntry[] = [];
        if (ocrResult.entries && ocrResult.entries.length > 0) {
          incomingEntries = ocrResult.entries;
        } else {
          const parsed = parseParticipantsDetailed(ocrResult.text, { defaultLevel });
          if (parsed.ok) {
            incomingEntries = parsed.players.map((p) => ({
              name: p.level === defaultLevel ? p.name : `${p.name} (${p.level})`,
              timestamp: null,
            }));
          }
        }

        if (incomingEntries.length > 0) {
          accumulatedBatches.push(incomingEntries);
        }
      }

      const mergedEntries = mergeAndSortOcrBatches(accumulatedBatches);

      setOcrBusy(false);

      if (mergedEntries.length === 0) {
        setOcrProgress(null);
        setError('No se reconocieron nombres válidos en la imagen. Prueba con una foto más clara.');
        return;
      }

      const parsedMerged = parseParticipantsDetailed(
        mergedEntries.map((e) => e.name).join('\n'),
        { defaultLevel },
      );

      if (!parsedMerged.ok) {
        setOcrProgress(null);
        setError('No se reconocieron nombres válidos en la imagen. Prueba con una foto más clara.');
        return;
      }

      const shortNames = firstNameOnly
        ? shortenToFirstNames(parsedMerged.players.map((p) => p.name))
        : parsedMerged.players.map((p) => p.name);

      const withRoster = applyRosterLevels(
        parsedMerged.players.map((p, idx) => ({ ...p, name: shortNames[idx] })),
        roster,
      );

      const formattedPreview = withRoster
        .map((p) => (p.level === defaultLevel ? p.name : `${p.name} (${p.level})`))
        .join('\n');

      setOcrBatches(accumulatedBatches);
      setOcrProvider(lastProvider);
      setOcrPreviewText(formattedPreview);
    },
    [defaultLevel, firstNameOnly, ocrBatches, ocrProvider, roster],
  );

  useEffect(() => {
    if (mode !== 'photo') return;

    function handleWindowPaste(event: globalThis.ClipboardEvent) {
      if (ocrBusy) return;
      const imageFiles = extractImagesFromDataTransfer(event.clipboardData);
      if (imageFiles.length > 0) {
        event.preventDefault();
        void processImageFiles(imageFiles, ocrPreviewText !== null);
      }
    }

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [mode, ocrBusy, ocrPreviewText, processImageFiles]);

  async function handleImageSelected(event: ChangeEvent<HTMLInputElement>, appendToCurrent = false) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (files.length === 0) return;
    await processImageFiles(files, appendToCurrent);
  }

  async function handlePasteButtonClick() {
    if (ocrBusy) return;
    setError(null);
    const clip = await readImageFromClipboard();
    if (!clip.ok) {
      setError(clip.error);
      return;
    }
    await processImageFiles([clip.file], ocrPreviewText !== null);
  }

  function handlePasteTextarea(event: ClipboardEvent<HTMLTextAreaElement>) {
    const imageFile = extractImageFromDataTransfer(event.clipboardData);
    if (imageFile) {
      event.preventDefault();
      setMode('photo');
      void processImageFiles([imageFile], false);
    }
  }

  function handlePasteZone(event: ClipboardEvent<HTMLDivElement>) {
    if (ocrBusy) return;
    const imageFile = extractImageFromDataTransfer(event.clipboardData);
    if (imageFile) {
      event.preventDefault();
      event.currentTarget.textContent = '';
      void processImageFiles([imageFile], ocrPreviewText !== null);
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
        await processImageFiles(
          [new File([blob], 'portapapeles.png', { type })],
          ocrPreviewText !== null,
        );
      } catch {
        setError('No se pudo leer la imagen pegada. Intenta elegirla desde la galería.');
      }
    }, 50);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (ocrBusy) return;
    const files = event.dataTransfer.files ? Array.from(event.dataTransfer.files) : [];
    if (files.length > 0) {
      void processImageFiles(files, ocrPreviewText !== null);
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
          <button type="submit" className="btn btn-secondary">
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
            <div className={`paste-buttons ${participantCount === 0 ? 'is-single' : ''}`}>
              {participantCount > 0 ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleTextImport(pasteText, 'append', false)}
                  >
                    Agregar a los {participantCount} actuales
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleTextImport(pasteText, 'replace', false)}
                  >
                    Reemplazar lista actual
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleTextImport(pasteText, 'replace', false)}
                >
                  Importar lista
                </button>
              )}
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
                  : 'Elegir imágenes, tomar foto o arrastrar aquí'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label="Seleccionar imagen o tomar foto"
                disabled={ocrBusy}
                onChange={(e) => void handleImageSelected(e, false)}
              />
            </label>
            <div className="photo-paste-row is-single">
              {isTouchDevice ? (
                <div
                  contentEditable={!ocrBusy}
                  suppressContentEditableWarning
                  inputMode="none"
                  role="textbox"
                  aria-label="Mantén presionado aquí para pegar imagen en iPhone"
                  data-placeholder="Mantén presionado aquí → Pegar imagen"
                  className="paste-image-zone"
                  onPaste={handlePasteZone}
                />
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={ocrBusy}
                  onClick={handlePasteButtonClick}
                >
                  Pegar imagen (Cmd+V / Ctrl+V)
                </button>
              )}
            </div>
          </div>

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
              <div className="ocr-preview-header">
                <label className="ocr-preview-title" htmlFor="ocr-preview-textarea">
                  Revisa y corrige los nombres detectados antes de importar:
                </label>
                <div className="ocr-preview-tools">
                  <label className="btn btn-ghost btn-ghost-pill ocr-add-more-btn">
                    + Otra foto
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      aria-label="Sumar otra foto a la vista previa"
                      onChange={(e) => void handleImageSelected(e, true)}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-ghost-danger"
                    onClick={() => {
                      setOcrPreviewText(null);
                      setOcrBatches([]);
                      setOcrProgress(null);
                    }}
                  >
                    Descartar
                  </button>
                </div>
              </div>
              {(ocrProvider || ocrBatches.length > 0) && (
                <p className="ocr-hint">
                  {ocrProvider && (
                    <>
                      Motor usado:{' '}
                      {ocrProvider === 'gemini'
                        ? 'Gemini Vision'
                        : ocrProvider === 'workers-ai'
                          ? 'Cloudflare Workers AI'
                          : 'OCR local (Tesseract)'}
                    </>
                  )}
                  {ocrBatches.length > 1 &&
                    ` · ${ocrBatches.length} imágenes combinadas (ordenadas por hora)`}
                </p>
              )}
              <NumberedTextarea
                id="ocr-preview-textarea"
                rows={5}
                ariaLabel="Vista previa editable de nombres reconocidos"
                value={ocrPreviewText}
                onChange={setOcrPreviewText}
              />
              <div className={`paste-buttons ${participantCount === 0 ? 'is-single' : ''}`}>
                {participantCount > 0 ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleTextImport(ocrPreviewText, 'append', true)}
                    >
                      Agregar a los {participantCount} actuales
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleTextImport(ocrPreviewText, 'replace', true)}
                    >
                      Reemplazar lista actual
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleTextImport(ocrPreviewText, 'replace', true)}
                  >
                    Importar nombres
                  </button>
                )}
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
