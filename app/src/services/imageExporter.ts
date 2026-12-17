import type { DrawOption } from '../domain/teamBalancer';
import { getTeamColorPreset } from '../domain/teamColors';

export type ImageFormat = 'png' | 'jpg';

export interface OptionBoxLayout {
  optionIndex: number;
  y: number;
  height: number;
  cols: number;
  rowsPerTeam: number;
  teamRows: number;
}

export interface ExportLayout {
  width: number;
  height: number;
  padding: number;
  cardWidth: number;
  headerHeight: number;
  teamHeaderHeight: number;
  pillHeight: number;
  pillGap: number;
  sectionBottomPad: number;
  optionGap: number;
  boxes: OptionBoxLayout[];
}

export function computeExportLayout(options: readonly DrawOption[]): ExportLayout {
  const width = 720;
  const padding = 28;
  const cardWidth = width - padding * 2;
  const headerHeight = 64;
  const teamHeaderHeight = 68;
  const pillHeight = 48;
  const pillGap = 12;
  const sectionBottomPad = 24;
  const optionGap = 28;

  let cursorY = padding;
  const boxes: OptionBoxLayout[] = [];

  for (const opt of options) {
    const teamCount = opt.teams.length;
    const cols = teamCount === 2 ? 2 : Math.min(2, teamCount);
    const teamRows = Math.ceil(teamCount / cols);
    const maxPlayers = Math.max(...opt.teams.map((t) => t.players.length), 1);
    const listHeight = maxPlayers * pillHeight + Math.max(0, maxPlayers - 1) * pillGap;
    const singleTeamGridRowHeight = teamHeaderHeight + listHeight + sectionBottomPad;
    const bodyHeight = teamRows * singleTeamGridRowHeight;
    const totalHeight = headerHeight + bodyHeight;

    boxes.push({
      optionIndex: opt.optionIndex,
      y: cursorY,
      height: totalHeight,
      cols,
      rowsPerTeam: maxPlayers,
      teamRows,
    });

    cursorY += totalHeight + optionGap;
  }

  const totalCanvasHeight =
    boxes.length > 0 ? cursorY - optionGap + padding : padding * 2 + 120;

  return {
    width,
    height: totalCanvasHeight,
    padding,
    cardWidth,
    headerHeight,
    teamHeaderHeight,
    pillHeight,
    pillGap,
    sectionBottomPad,
    optionGap,
    boxes,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function renderOptionsToBlob(
  options: readonly DrawOption[],
  format: ImageFormat,
  teamColors: readonly string[] = [],
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('La exportación de imagen requiere un entorno de navegador.');
  }

  const layout = computeExportLayout(options);
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = layout.width * scale;
  canvas.height = layout.height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo Canvas 2D.');
  }

  ctx.scale(scale, scale);

  // Fondo exterior
  ctx.fillStyle = '#0d0f14';
  ctx.fillRect(0, 0, layout.width, layout.height);

  options.forEach((opt, optIdx) => {
    const box = layout.boxes[optIdx];
    const cardX = layout.padding;
    const cardY = box.y;
    const cardW = layout.cardWidth;
    const cardH = box.height;

    // Contenedor de opción con recorte redondeado
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.clip();

    // Cabecera OPCIÓN N
    ctx.fillStyle = '#1f2329';
    ctx.fillRect(cardX, cardY, cardW, layout.headerHeight);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`OPCIÓN ${opt.optionIndex}`, cardX + cardW / 2, cardY + layout.headerHeight / 2);

    const colW = cardW / box.cols;
    const singleGridRowH = (cardH - layout.headerHeight) / box.teamRows;

    opt.teams.forEach((team, teamIdx) => {
      const col = teamIdx % box.cols;
      const row = Math.floor(teamIdx / box.cols);
      const tx = cardX + col * colW;
      const ty = cardY + layout.headerHeight + row * singleGridRowH;
      const preset = getTeamColorPreset(team.index, teamColors);

      // Fondo de columna
      ctx.fillStyle = preset.bg;
      ctx.fillRect(tx, ty, colW, singleGridRowH);

      // Título EQUIPO X
      ctx.fillStyle = preset.text;
      ctx.font = '700 17px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`EQUIPO ${team.index}`, tx + colW / 2, ty + 30);

      // Línea divisoria sutil bajo el título
      ctx.fillStyle = preset.divider;
      ctx.fillRect(tx + colW / 2 - 22, ty + 48, 44, 2);

      // Tarjetas de jugadores (sin niveles)
      const pillMarginX = 22;
      const pillW = colW - pillMarginX * 2;
      let pillY = ty + layout.teamHeaderHeight;

      for (const player of team.players) {
        drawRoundedRect(ctx, tx + pillMarginX, pillY, pillW, layout.pillHeight, 12);
        ctx.fillStyle = preset.pillBg;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = preset.pillBorder;
        ctx.stroke();

        ctx.fillStyle = preset.text;
        ctx.font = '600 17px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(player.name, tx + colW / 2, pillY + layout.pillHeight / 2, pillW - 18);

        pillY += layout.pillHeight + layout.pillGap;
      }
    });

    ctx.restore();

    // Borde exterior de la tarjeta de opción
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#2d333d';
    ctx.stroke();
  });

  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.92 : undefined;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('No se pudo generar la imagen.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

export async function buildExportFiles(
  options: readonly DrawOption[],
  format: ImageFormat,
  mode: 'combined' | 'separate',
  teamColors: readonly string[] = [],
): Promise<File[]> {
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpg' ? 'jpg' : 'png';

  if (mode === 'combined' || options.length === 1) {
    const blob = await renderOptionsToBlob(options, format, teamColors);
    const filename =
      options.length === 1
        ? `rifajusta-opcion-${options[0].optionIndex}.${ext}`
        : `rifajusta-opciones.${ext}`;
    return [new File([blob], filename, { type: mimeType })];
  }

  const files: File[] = [];
  for (const opt of options) {
    const blob = await renderOptionsToBlob([opt], format, teamColors);
    files.push(new File([blob], `rifajusta-opcion-${opt.optionIndex}.${ext}`, { type: mimeType }));
  }
  return files;
}

export function triggerFileDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareOrDownloadFiles(
  files: readonly File[],
  title = 'Equipos RifaJusta',
): Promise<'shared' | 'downloaded'> {
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [...files] })
  ) {
    await navigator.share({
      title,
      files: [...files],
    });
    return 'shared';
  }

  for (const file of files) {
    triggerFileDownload(file);
  }
  return 'downloaded';
}
