import { useState } from 'react';
import { formatOptionsText } from '../domain/formatTeamsText';
import type { DrawOption } from '../domain/teamBalancer';
import {
  buildExportFiles,
  shareOrDownloadFiles,
  triggerFileDownload,
  type ImageFormat,
} from '../services/imageExporter';

interface TeamsResultProps {
  options: readonly DrawOption[];
}

export function TeamsResult({ options }: TeamsResultProps) {
  const [showLevelsPreview, setShowLevelsPreview] = useState(false);
  const [format, setFormat] = useState<ImageFormat>('png');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleCopy() {
    const text = formatOptionsText(options);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Portapapeles no disponible');
      }
      await navigator.clipboard.writeText(text);
      setExportError(null);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setExportError('No se pudo copiar al portapapeles en este navegador.');
    }
  }

  async function handleDownload(mode: 'combined' | 'separate', targetOptions = options) {
    setBusy(true);
    setExportError(null);
    setActionMessage(null);
    try {
      const files = await buildExportFiles(targetOptions, format, mode);
      for (const file of files) {
        triggerFileDownload(file);
      }
      setActionMessage(
        files.length > 1
          ? `Se descargaron ${files.length} imágenes (${format.toUpperCase()}).`
          : `Imagen descargada (${format.toUpperCase()}).`,
      );
    } catch {
      setExportError('No se pudo generar la imagen en este navegador.');
    } finally {
      setBusy(false);
    }
  }

  async function handleShare(mode: 'combined' | 'separate', targetOptions = options) {
    setBusy(true);
    setExportError(null);
    setActionMessage(null);
    try {
      const files = await buildExportFiles(targetOptions, format, mode);
      const outcome = await shareOrDownloadFiles(files, 'Equipos RifaJusta');
      setActionMessage(
        outcome === 'shared'
          ? 'Listo para compartir.'
          : `Imagen descargada (${format.toUpperCase()}).`,
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setExportError('No se pudo compartir la imagen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel result-panel" aria-label="Equipos sorteados">
      <div className="panel-header">
        <div>
          <h2>Resultado ({options.length === 1 ? '1 opción' : `${options.length} opciones`})</h2>
          <label className="inline-checkbox preview-toggle">
            <input
              type="checkbox"
              checked={showLevelsPreview}
              onChange={(e) => setShowLevelsPreview(e.target.checked)}
            />
            <span>Mostrar niveles (solo vista previa)</span>
          </label>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleCopy}>
          {copyStatus === 'copied' ? '¡Copiado!' : 'Copiar texto'}
        </button>
      </div>

      <div className="export-toolbar" aria-label="Opciones de exportación de imagen">
        <div className="format-row">
          <span className="format-label">Formato de imagen:</span>
          <div className="format-pills" role="group" aria-label="Formato de imagen">
            <button
              type="button"
              className={`pill-btn ${format === 'png' ? 'is-active' : ''}`}
              aria-pressed={format === 'png'}
              onClick={() => setFormat('png')}
            >
              PNG
            </button>
            <button
              type="button"
              className={`pill-btn ${format === 'jpg' ? 'is-active' : ''}`}
              aria-pressed={format === 'jpg'}
              onClick={() => setFormat('jpg')}
            >
              JPG
            </button>
          </div>
        </div>

        <div className="export-buttons">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => handleShare('combined')}
          >
            Compartir
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => handleDownload('combined')}
          >
            {options.length > 1 ? 'Descargar todas (1 imagen)' : `Descargar ${format.toUpperCase()}`}
          </button>
          {options.length > 1 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => handleDownload('separate')}
            >
              Descargar por separado
            </button>
          )}
        </div>
      </div>

      {actionMessage && (
        <p className="status-ok" role="status">
          {actionMessage}
        </p>
      )}
      {exportError && (
        <p className="alert-error" role="alert">
          {exportError}
        </p>
      )}

      <div className="options-stack">
        {options.map((opt) => (
          <div key={opt.optionIndex} className="option-card">
            <div className="option-card-header">
              <h3>OPCIÓN {opt.optionIndex}</h3>
              {options.length > 1 && (
                <button
                  type="button"
                  className="btn-mini"
                  disabled={busy}
                  onClick={() => handleShare('separate', [opt])}
                >
                  Compartir #{opt.optionIndex}
                </button>
              )}
            </div>

            {showLevelsPreview && (
              <p className="option-balance-note">
                Diferencia máxima de nivel: <strong>{opt.maxLevelDiff}</strong>
              </p>
            )}

            <div className={`teams-grid ${opt.teams.length === 2 ? 'is-two-teams' : ''}`}>
              {opt.teams.map((team) => {
                const isLight = team.index % 2 === 0;
                return (
                  <article
                    key={team.index}
                    className={`team-card ${isLight ? 'team-light' : 'team-dark'}`}
                  >
                    <header className="team-card-header">
                      <h4>EQUIPO {team.index}</h4>
                      {showLevelsPreview && (
                        <span className="team-stats">
                          Nivel {team.totalLevel} · Prom {team.averageLevel}
                        </span>
                      )}
                    </header>
                    <ul className="team-players">
                      {team.players.map((player, idx) => (
                        <li
                          key={`${player.id ?? player.name}-${idx}`}
                          className="team-player-pill"
                        >
                          <span>{player.name}</span>
                          {showLevelsPreview && (
                            <span className="pill-level">N{player.level}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
