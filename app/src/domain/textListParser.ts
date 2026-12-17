export interface ParsedPlayer {
  name: string;
  level: number;
}

export interface DetailedParsedPlayer extends ParsedPlayer {
  hasExplicitLevel: boolean;
}

export type DetailedParseOutcome =
  | {
      ok: true;
      players: DetailedParsedPlayer[];
    }
  | {
      ok: false;
      error: string;
    };

export interface ParseOptions {
  defaultLevel?: number;
}

export type ParseOutcome =
  | {
      ok: true;
      players: ParsedPlayer[];
    }
  | {
      ok: false;
      error: string;
    };

const LEADING_DECORATION_RE = /^(?:[^\p{L}\p{N}+]|\+(?!\d))+/u;
const LEADING_NUMBERING_RE = /^\d{1,3}(?:\s*[.):\-–—]\s*|\s+(?=\p{L}))/u;
const AVATAR_ARTIFACT_RE =
  /^(?:[$»«]|MA|ww|[A-Za-z]\s*[+»«—–=]|[A-Za-z](?=\s+\p{L}{2,}))\s*[—–\-+»«=]?\s+(?=\p{L})/u;
const PHONE_NUMBER_RE = /^\+\d{2,3}[\s\-]\d[\d\s\-]{5,}$/;

const WHATSAPP_NOISE_LINE_RE =
  /^\s*(?:visto por|le[ií]do por|entregado a|read by|delivered to|poll votes|votos de la encuesta|me apunto(?:\s+\d+\s+votes?)?|\d+\s+votes?|ere-?day|yester-?day|vesterday|(?:jugador(?:es)?|nombre(?:s)?|participante(?:s)?)(?:\s+nivel)?)\s*$|\bLIBERTY\b/i;

const INLINE_TIMESTAMP_RE =
  /(?:^|\s+)(?:["'“”$»«EWY]|MA|ww)?\s*(?:(?:yesterday|vesterday|today|ayer|hoy)(?:\s*(?:at|a\s*las?))?\s*\d{0,2}:?\d{0,2}\s*(?:am|pm)?|\b\d{1,2}:\d{2}\s*(?:am|pm)\b).*$/i;

const TRAILING_LEVEL_PATTERNS: RegExp[] = [
  /\s*\(([1-5])\)\s*$/,
  /\s*\[([1-5])\]\s*$/,
  /\s*[:\-–—]\s*([1-5])\s*$/,
  /\s+([1-5])\s*$/,
];

function formatWordCase(word: string): string {
  const letters = word.match(/\p{L}/gu);
  if (!letters || letters.length === 0) return word;

  const isAllUpper = word === word.toLocaleUpperCase('es');
  const isAllLower = word === word.toLocaleLowerCase('es');

  // Respeta capitalización mixta intencional (ej. McDonald) y preserva iniciales (D.)
  if (!isAllUpper && !isAllLower) return word;

  const lower = word.toLocaleLowerCase('es');
  return lower.replace(/\p{L}/u, (first) => first.toLocaleUpperCase('es'));
}

export function formatPlayerNameCase(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.startsWith('+')) return trimmed;
  return trimmed
    .split(/\s+/)
    .map((word) => formatWordCase(word))
    .join(' ');
}

function cleanLeadingPrefixes(raw: string): string {
  let current = raw.trim();
  let previous = '';
  while (current !== previous) {
    previous = current;
    current = current
      .replace(LEADING_DECORATION_RE, '')
      .replace(LEADING_NUMBERING_RE, '')
      .replace(AVATAR_ARTIFACT_RE, '')
      .replace(LEADING_DECORATION_RE, '')
      .trim();
  }
  return current;
}

function extractNameAndLevel(
  token: string,
  defaultLevel: number,
): DetailedParsedPlayer | null {
  let text = cleanLeadingPrefixes(token);
  if (!text) return null;

  if (PHONE_NUMBER_RE.test(text)) {
    return {
      name: text.replace(/\s{2,}/g, ' ').trim(),
      level: defaultLevel,
      hasExplicitLevel: false,
    };
  }

  let level = defaultLevel;
  let hasExplicitLevel = false;
  for (const pattern of TRAILING_LEVEL_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      level = Number(match[1]);
      hasExplicitLevel = true;
      text = text.slice(0, match.index).trim();
      break;
    }
  }

  // Limpiar puntuación residual y puntos suspensivos (ASCII o Unicode …) al final.
  text = text
    .replace(/(?:\.{2,}|\u2026)+$/g, '')
    .replace(/[\s\-–—:,;]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Limpieza extra de prefijos si quedó algún símbolo tras recortar niveles o sufijos
  text = cleanLeadingPrefixes(text);

  // Debe contener al menos 2 letras y no ser un artefacto de 2 mayúsculas sueltas (ej. "NV").
  const letterCount = (text.match(/\p{L}/gu) ?? []).length;
  if (!text || letterCount < 2 || /^[A-ZÁÉÍÓÚÑ]{2}$/.test(text)) {
    return null;
  }

  return { name: formatPlayerNameCase(text), level, hasExplicitLevel };
}

/**
 * Extrae participantes indicando si cada nivel venía explícito en el texto o fue asignado por defecto.
 */
export function parseParticipantsDetailed(
  input: string,
  options: ParseOptions = {},
): DetailedParseOutcome {
  const defaultLevel = options.defaultLevel ?? 3;
  if (!Number.isInteger(defaultLevel) || defaultLevel < 1 || defaultLevel > 5) {
    return {
      ok: false,
      error: 'El nivel por defecto debe ser un número entero entre 1 y 5.',
    };
  }

  if (typeof input !== 'string' || !input.trim()) {
    return {
      ok: false,
      error: 'No se encontraron participantes válidos en el texto.',
    };
  }

  const players: DetailedParsedPlayer[] = [];
  const lines = input.split(/\r?\n/);
  let previousLineWasUnregisteredAlias = false;

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) {
      previousLineWasUnregisteredAlias = false;
      continue;
    }

    // Ignorar encabezados tipo "Confirmados:" o "Lista jueves:" sin datos posteriores.
    if (line.endsWith(':')) {
      previousLineWasUnregisteredAlias = false;
      continue;
    }

    // Ignorar líneas de metadatos/encabezados de WhatsApp.
    if (WHATSAPP_NOISE_LINE_RE.test(line)) {
      previousLineWasUnregisteredAlias = false;
      continue;
    }

    // Recortar timestamps inline (ej. "GABO EXPRESS yesterday 6:32 PM" -> "GABO EXPRESS").
    const withoutTimestamp = line.replace(INLINE_TIMESTAMP_RE, '').trim();
    if (!withoutTimestamp) {
      previousLineWasUnregisteredAlias = false;
      continue;
    }
    line = withoutTimestamp;

    // Verificar si tras limpiar prefijos quedó un encabezado de WhatsApp (ej. "< Poll votes").
    if (WHATSAPP_NOISE_LINE_RE.test(cleanLeadingPrefixes(line))) {
      previousLineWasUnregisteredAlias = false;
      continue;
    }

    // Si es un teléfono internacional justo debajo de un alias no guardado (~nombre...), omitirlo.
    const cleanedCandidate = cleanLeadingPrefixes(line);
    if (previousLineWasUnregisteredAlias && PHONE_NUMBER_RE.test(cleanedCandidate)) {
      previousLineWasUnregisteredAlias = false;
      continue;
    }

    const looksLikeUnregisteredAlias =
      /^[~—–\u2010-\u2015\u2212]/.test(line) || /(?:\.{2,}|\u2026)\s*$/.test(line);

    let addedOnThisLine = false;
    const segments = line.split(/[,;]+/);
    for (const segment of segments) {
      const parsed = extractNameAndLevel(segment, defaultLevel);
      if (parsed) {
        players.push(parsed);
        addedOnThisLine = true;
      }
    }
    previousLineWasUnregisteredAlias = addedOnThisLine && looksLikeUnregisteredAlias;
  }

  if (players.length === 0) {
    return {
      ok: false,
      error: 'No se encontraron participantes válidos en el texto.',
    };
  }

  return { ok: true, players };
}

/**
 * Extrae participantes (nombre limpio y nivel 1..5) desde texto libre,
 * listas de WhatsApp, numeraciones, viñetas, capturas OCR o elementos separados por comas.
 */
export function parseParticipantsText(
  input: string,
  options: ParseOptions = {},
): ParseOutcome {
  const detailed = parseParticipantsDetailed(input, options);
  if (!detailed.ok) {
    return detailed;
  }
  return {
    ok: true,
    players: detailed.players.map(({ name, level }) => ({ name, level })),
  };
}

/**
 * Acorta nombres completos al primer nombre (ej. "Walter Esteban Luis Primo" -> "Walter").
 * Conserva teléfonos internacionales (+...) y desambigua homónimos con inicial del segundo término.
 */
export function shortenToFirstNames(names: readonly string[]): string[] {
  const bases = names.map((raw) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('+')) return trimmed;
    const parts = trimmed.split(/\s+/);
    const firstValid = parts.find((p) => (p.match(/\p{L}/gu) ?? []).length >= 2);
    return firstValid || parts[0] || trimmed;
  });

  const counts = new Map<string, number>();
  for (const base of bases) {
    const key = base.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return names.map((raw, idx) => {
    const trimmed = raw.trim();
    const base = bases[idx];
    if (!trimmed || trimmed.startsWith('+')) return trimmed;
    if ((counts.get(base.toLowerCase()) ?? 0) > 1) {
      const parts = trimmed.split(/\s+/);
      if (parts.length > 1 && parts[1]) {
        return `${base} ${parts[1][0].toUpperCase()}.`;
      }
    }
    return base;
  });
}
