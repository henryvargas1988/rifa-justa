import { describe, expect, it } from 'vitest';
import { getTeamColorPreset } from './teamColors';

describe('teamColors', () => {
  it('asigna defaults 1: Negro, 2: Blanco, 3: Rojo, 4: Azul', () => {
    expect(getTeamColorPreset(1).id).toBe('black');
    expect(getTeamColorPreset(2).id).toBe('white');
    expect(getTeamColorPreset(3).id).toBe('red');
    expect(getTeamColorPreset(4).id).toBe('blue');
  });

  it('usa colores personalizados cuando son válidos y cae al default si no existen', () => {
    expect(getTeamColorPreset(1, ['red', 'yellow']).id).toBe('red');
    expect(getTeamColorPreset(2, ['red', 'yellow']).id).toBe('yellow');
    expect(getTeamColorPreset(3, ['red', 'invalid-id']).id).toBe('red');
  });
});
