import { useState, type CSSProperties } from 'react';
import { formatOptionsText } from '../domain/formatTeamsText';
import type { DrawOption } from '../domain/teamBalancer';
import { getTeamColorPreset, TEAM_COLOR_PRESETS } from '../domain/teamColors';
import {
  buildExportFiles,
  shareOrDownloadFiles,
  triggerFileDownload,
  type ImageFormat,
} from '../services/imageExporter';

interface TeamsResultProps {
  options: readonly DrawOption[];
  teamColors: readonly string[];
  onChangeTeamColor: (teamIndex: number, colorId: string) => void;
  onResetTeamColors: () => void;
}

export function TeamsResult({
  options,
  teamColors,
  onChangeTeamColor,
  onResetTeamColors,
}: TeamsResultProps) {
  const [showLevelsPreview, setShowLevelsPreview] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [format, setFormat] = useState<ImageFormat>('png');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const teamCount = options[0]?.teams.length ?? 2;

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
      const files = await buildExportFiles(targetOptions, format, mode, teamColors);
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
      const files = await buildExportFiles(targetOptions, format, mode, teamColors);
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
          <span className="format-label">Formato y estilo:</span>
          <div className="format-pills" role="group" aria-label="Formato de imagen">
            <button
              type="button"
              className={`pill-btn ${showColorPicker ? 'is-active' : ''}`}
              aria-expanded={showColorPicker}
              onClick={() => setShowColorPicker((v) => !v)}
            >
              Colores
            </button>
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

        {showColorPicker && (
          <div className="color-picker-panel" aria-label="Personalizar colores de equipos">
            {Array.from({ length: teamCount }, (_, i) => i + 1).map((teamIdx) => {
              const activePreset = getTeamColorPreset(teamIdx, teamColors);
              return (
                <div key={teamIdx} className="color-team-row">
                  <span className="color-team-label">Equipo {teamIdx}</span>
                  <div className="color-swatches">
                    {TEAM_COLOR_PRESETS.map((preset) => {
                      const isSelected = activePreset.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          className={`color-swatch ${isSelected ? 'is-selected' : ''}`}
                          style={{ backgroundColor: preset.swatch }}
                          aria-label={`Equipo ${teamIdx} color ${preset.label}`}
                          aria-pressed={isSelected}
                          title={preset.label}
                          onClick={() => onChangeTeamColor(teamIdx, preset.id)}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <button type="button" className="btn btn-ghost" onClick={onResetTeamColors}>
              Restablecer colores por defecto
            </button>
          </div>
        )}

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
                const preset = getTeamColorPreset(team.index, teamColors);
                const teamStyle = {
                  '--team-bg': preset.bg,
                  '--team-text': preset.text,
                  '--team-pill-bg': preset.pillBg,
                  '--team-pill-border': preset.pillBorder,
                } as CSSProperties;

                return (
                  <article
                    key={team.index}
                    className="team-card team-themed"
                    style={teamStyle}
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
                            <span className="pill-level">★{player.level}</span>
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
