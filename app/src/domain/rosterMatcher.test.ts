import { describe, expect, it } from 'vitest';
import { applyRosterLevels, matchRosterLevel, type RosterEntry } from './rosterMatcher';

const sampleRoster: RosterEntry[] = [
  { name: 'Jabón', level: 4, updatedAt: 100 },
  { name: 'Gabo Express', level: 5, updatedAt: 100 },
  { name: 'Adrian', level: 5, updatedAt: 100 },
  { name: 'Daniel D.', level: 4, updatedAt: 100 },
  { name: 'Daniel R.', level: 2, updatedAt: 100 },
  { name: 'Mario', level: 3, updatedAt: 100 },
];

describe('matchRosterLevel', () => {
  it('encuentra coincidencia exacta ignorando tildes y mayúsculas', () => {
    expect(matchRosterLevel('jabon', sampleRoster)).toBe(4);
    expect(matchRosterLevel('JABÓN', sampleRoster)).toBe(4);
  });

  it('encuentra coincidencia por primer nombre cuando no hay ambigüedad', () => {
    expect(matchRosterLevel('Gabo', sampleRoster)).toBe(5);
  });

  it('no adivina cuando hay homónimos ambiguos en el catálogo', () => {
    expect(matchRosterLevel('Daniel', sampleRoster)).toBeNull();
  });

  it('tolera un error menor de OCR en nombres largos sin falsos positivos en cortos', () => {
    expect(matchRosterLevel('Adr1an', sampleRoster)).toBe(5);
    expect(matchRosterLevel('Marco', sampleRoster)).toBeNull();
  });
});

describe('applyRosterLevels', () => {
  it('autocompleta nivel del catálogo solo cuando no vino explícito en el texto', () => {
    const result = applyRosterLevels(
      [
        { name: 'Gabo', level: 3, hasExplicitLevel: false },
        { name: 'Jabón', level: 2, hasExplicitLevel: true },
        { name: 'Nuevo', level: 3, hasExplicitLevel: false },
      ],
      sampleRoster,
    );

    expect(result).toEqual([
      { name: 'Gabo', level: 5, matchedFromRoster: true },
      { name: 'Jabón', level: 2, matchedFromRoster: false },
      { name: 'Nuevo', level: 3, matchedFromRoster: false },
    ]);
  });
});
