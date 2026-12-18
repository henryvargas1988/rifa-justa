import { describe, expect, it, vi } from 'vitest';
import type { DrawOption } from '../domain/teamBalancer';
import { computeExportLayout, shareOrDownloadFiles } from './imageExporter';

const sampleOption: DrawOption = {
  optionIndex: 1,
  maxLevelDiff: 0,
  teams: [
    {
      index: 1,
      players: [
        { name: 'Adrian', level: 5 },
        { name: 'Mino', level: 3 },
      ],
      totalLevel: 8,
      averageLevel: 4,
    },
    {
      index: 2,
      players: [
        { name: 'Walter', level: 4 },
        { name: 'Betho', level: 4 },
      ],
      totalLevel: 8,
      averageLevel: 4,
    },
  ],
};

describe('imageExporter', () => {
  it('calcula dimensiones crecientes cuando hay múltiples opciones', () => {
    const single = computeExportLayout([sampleOption]);
    const double = computeExportLayout([
      sampleOption,
      { ...sampleOption, optionIndex: 2 },
    ]);

    expect(single.boxes).toHaveLength(1);
    expect(double.boxes).toHaveLength(2);
    expect(double.height).toBeGreaterThan(single.height);
    expect(double.boxes[1].y).toBeGreaterThan(double.boxes[0].y + double.boxes[0].height);
  });

  it('usa navigator.share cuando el navegador soporta compartir archivos', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const canShareMock = vi.fn().mockReturnValue(true);

    Object.defineProperty(navigator, 'share', { value: shareMock, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: canShareMock, configurable: true });

    const file = new File(['png'], 'equipos.png', { type: 'image/png' });
    const result = await shareOrDownloadFiles([file], 'Equipos RifaJusta');

    expect(result).toBe('shared');
    expect(shareMock).toHaveBeenCalledWith({ files: [file] });
  });

  it('usa descarga como respaldo cuando navigator.canShare no está disponible', async () => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });

    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const file = new File(['jpg'], 'equipos.jpg', { type: 'image/jpeg' });
    const result = await shareOrDownloadFiles([file]);

    expect(result).toBe('downloaded');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });
});
