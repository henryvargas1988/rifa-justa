import { describe, expect, it } from 'vitest';
import { parseParticipantsText, shortenToFirstNames } from './textListParser';

describe('parseParticipantsText - validaciones y errores', () => {
  it('rechaza defaultLevel fuera de 1..5 o no entero', () => {
    const low = parseParticipantsText('Adrian, Walter', { defaultLevel: 0 });
    expect(low.ok).toBe(false);

    const high = parseParticipantsText('Adrian, Walter', { defaultLevel: 6 });
    expect(high.ok).toBe(false);

    const decimal = parseParticipantsText('Adrian, Walter', { defaultLevel: 2.5 });
    expect(decimal.ok).toBe(false);
  });

  it('reporta error explícito cuando el texto está vacío o solo tiene ruido', () => {
    expect(parseParticipantsText('').ok).toBe(false);
    expect(parseParticipantsText('   \n  \n  ').ok).toBe(false);
    expect(parseParticipantsText('Confirmados:\n---\n⚽🔥\n123').ok).toBe(false);
  });
});

describe('parseParticipantsText - formatos de lista', () => {
  it('extrae nombres separados por saltos de línea, comas y punto y coma', () => {
    const res = parseParticipantsText('Adrian, Mino; Jose Daniel\nVictor\r\nFer');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players).toEqual([
      { name: 'Adrian', level: 3 },
      { name: 'Mino', level: 3 },
      { name: 'Jose Daniel', level: 3 },
      { name: 'Victor', level: 3 },
      { name: 'Fer', level: 3 },
    ]);
  });

  it('limpia numeraciones, viñetas y emojis iniciales', () => {
    const input = `
      1. Adrian
      2) Mino
      3 - Jose Daniel
      4- Victor
      - Fer
      * Daniel
      • Walter
      ✅ Betho
      ⚽ Gabo
    `;
    const res = parseParticipantsText(input, { defaultLevel: 4 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players.map((p) => p.name)).toEqual([
      'Adrian',
      'Mino',
      'Jose Daniel',
      'Victor',
      'Fer',
      'Daniel',
      'Walter',
      'Betho',
      'Gabo',
    ]);
    expect(res.players.every((p) => p.level === 4)).toBe(true);
  });

  it('detecta niveles opcionales (1..5) en distintos formatos', () => {
    const input = `
      1. Adrian 5
      2. Mino (4)
      3. Jose Daniel [3]
      4. Victor - 2
      5. Fer: 1
      6. Daniel
    `;
    const res = parseParticipantsText(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players).toEqual([
      { name: 'Adrian', level: 5 },
      { name: 'Mino', level: 4 },
      { name: 'Jose Daniel', level: 3 },
      { name: 'Victor', level: 2 },
      { name: 'Fer', level: 1 },
      { name: 'Daniel', level: 3 },
    ]);
  });

  it('ignora encabezados comunes terminados en dos puntos y líneas vacías', () => {
    const input = `
      Confirmados jueves:

      1. Mario (4)
      2. Jonathan (5)

      Suplentes:
      - Jabón 3
    `;
    const res = parseParticipantsText(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players).toEqual([
      { name: 'Mario', level: 4 },
      { name: 'Jonathan', level: 5 },
      { name: 'Jabón', level: 3 },
    ]);
  });

  it('conserva nombres duplicados si vienen explícitos en la lista', () => {
    const res = parseParticipantsText('Carlos 4\nCarlos 2');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players).toEqual([
      { name: 'Carlos', level: 4 },
      { name: 'Carlos', level: 2 },
    ]);
  });

  it('filtra timestamps de WhatsApp, limpia ~ y artefactos de avatares y conserva teléfonos con +', () => {
    const ocrFromWhatsapp = `
      ~ Henry
      Yesterday at 9:10 AM
      MA Gabo Express
      “Yesterday at 6:32 PM
      +506 8583 1390
      “Yesterday at 11:09 AM
      $ — Walter Esteban Luis Primo
      E Yesterday at9:26 AM
      Adrian Lauren
      Yesterday at 9:17 AM
      Jonathan Cedeno Mejengas
      ww Yesterday at 9:12 AM
      » — Daniel Dskf Compa Esteban Primo
      “Yesterday at 9:11 AM
      Betho Luis Primo
      Yesterday at 9:11 AM
      Victor Gerald
      Y Vesterdayat9:11AM
    `;

    const res = parseParticipantsText(ocrFromWhatsapp);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players.map((p) => p.name)).toEqual([
      'Henry',
      'Gabo Express',
      '+506 8583 1390',
      'Walter Esteban Luis Primo',
      'Adrian Lauren',
      'Jonathan Cedeno Mejengas',
      'Daniel Dskf Compa Esteban Primo',
      'Betho Luis Primo',
      'Victor Gerald',
    ]);
  });

  it('limpia artefactos de avatar con minúscula suelta o símbolo (A +, f, e», a)', () => {
    const input = `
      Henry
      A + Gabo Express
      +506 85831390
      f Walter Esteban Luis Primo
      Adrian Lauren
      Jonathan Cedeno Mejengas
      e» Daniel Dskf Compa Esteban Primo
      a Betho Luis Primo
      Victor Gerald
    `;
    const res = parseParticipantsText(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players.map((p) => p.name)).toEqual([
      'Henry',
      'Gabo Express',
      '+506 85831390',
      'Walter Esteban Luis Primo',
      'Adrian Lauren',
      'Jonathan Cedeno Mejengas',
      'Daniel Dskf Compa Esteban Primo',
      'Betho Luis Primo',
      'Victor Gerald',
    ]);
  });

  it('acorta al primer nombre conservando teléfonos y desambiguando homónimos', () => {
    const shortened = shortenToFirstNames([
      'Walter Esteban Luis Primo',
      'Gabo Express',
      '+506 85831390',
      'Daniel Dskf Compa Esteban Primo',
      'Daniel Rojas',
    ]);
    expect(shortened).toEqual([
      'Walter',
      'Gabo',
      '+506 85831390',
      'Daniel D.',
      'Daniel R.',
    ]);
  });

  it('conserva nombres cuando el timestamp de WhatsApp viene en la misma línea (Poll votes iOS)', () => {
    const pollVotesOcr = `
      < Poll votes
      Me apunto 9 votes
      You yesterday 9:10 AM
      GABO EXPRESS yesterday 6:32 PM
      ~josedanielzunig... yesterday 11:09 AM
      +506 8583 1390
      Walter Esteban Lu... yesterday 9:26 AM
      Adrian Lauren yesterday 9:17 AM
      Jonathan Cedeno... yesterday 9:12 AM
      Daniel Dskf Comp... yesterday 9:11 AM
      Betho Luis Primo yesterday 9:11 AM
      Victor Gerald yesterday 9:11 AM
    `;

    const res = parseParticipantsText(pollVotesOcr);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.players.map((p) => p.name)).toEqual([
      'You',
      'GABO EXPRESS',
      'josedanielzunig',
      '+506 8583 1390',
      'Walter Esteban Lu',
      'Adrian Lauren',
      'Jonathan Cedeno',
      'Daniel Dskf Comp',
      'Betho Luis Primo',
      'Victor Gerald',
    ]);
  });

  it('ignora ruido de barra de estado (LIBERTY) y artefactos iniciales (=, [, D, O) antes del nombre', () => {
    const res = parseParticipantsText('all LIBERTY 72%\nD You\n[ GABO EXPRESS\nO Walter\n= Adrian');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.players.map((p) => p.name)).toEqual(['You', 'GABO EXPRESS', 'Walter', 'Adrian']);
    expect(shortenToFirstNames(res.players.map((p) => p.name))).toEqual([
      'You',
      'GABO',
      'Walter',
      'Adrian',
    ]);
  });

  it('limpia +) y rayas unicode iniciales sin romper teléfonos +506, y filtra ere-day', () => {
    const res = parseParticipantsText('―josedanielzunig\nere-day\n+506 8583 1390\n+) Walter Esteban Lu');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.players.map((p) => p.name)).toEqual([
      'josedanielzunig',
      '+506 8583 1390',
      'Walter Esteban Lu',
    ]);
    expect(shortenToFirstNames(res.players.map((p) => p.name))).toEqual([
      'josedanielzunig',
      '+506 8583 1390',
      'Walter',
    ]);
  });
});
