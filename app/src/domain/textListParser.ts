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

const LEADING_DECORATION_RE =
  /^(?:[\s\-*•·▪▫►▸‣◦✔✓✅⚽🏀🏐🔥⭐★☆👉📌👤👥~$»«<>=\[\]()—–\u2012-\u2015|\uFE0F“”"']|\+(?!\d))+/u;
const LEADING_NUMBERING_RE = /^\d{1,3}(?:\s*[.):\-–—]\s*|\s+(?=\p{L}))/u;
const AVATAR_ARTIFACT_RE =
  /^(?:[$»«]|MA|ww|[A-Za-z]\s*[+»«—–=]|[A-Za-z](?=\s+\p{L}{2,}))\s*[—–\-+»«=]?\s+(?=\p{L})/u;
const PHONE_NUMBER_RE = /^\+\d{2,3}[\s\-]\d[\d\s\-]{5,}$/;

const WHATSAPP_NOISE_LINE_RE =
  /^\s*(?:visto por|le[ií]do por|entregado a|read by|delivered to|poll votes|votos de la encuesta|me apunto(?:\s+\d+\s+votes?)?|\d+\s+votes?|ere-?day|yester-?day|vesterday)\s*$|\bLIBERTY\b/i;

const INLINE_TIMESTAMP_RE =
  /(?:^|\s+)(?:["'“”$»«EWY]|MA|ww)?\s*(?:(?:yesterday|vesterday|today|ayer|hoy)(?:\s*(?:at|a\s*las?))?\s*\d{0,2}:?\d{0,2}\s*(?:am|pm)?|\b\d{1,2}:\d{2}\s*(?:am|pm)\b).*$/i;

const TRAILING_LEVEL_PATTERNS: RegExp[] = [
  /\s*\(([1-5])\)\s*$/,
  /\s*\[([1-5])\]\s*$/,
  /\s*[:\-–—]\s*([1-5])\s*$/,
  /\s+([1-5])\s*$/,
];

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

  // Limpiar puntuación residual y puntos suspensivos de truncado al final.
  text = text
    .replace(/\.{2,}$/g, '')
    .replace(/[\s\-–—:,;]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Debe contener al menos 2 letras para evitar artefactos como "<" o letras sueltas.
  const letterCount = (text.match(/\p{L}/gu) ?? []).length;
  if (!text || letterCount < 2) {
    return null;
  }

  return { name: text, level, hasExplicitLevel };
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

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    // Ignorar encabezados tipo "Confirmados:" o "Lista jueves:" sin datos posteriores.
    if (line.endsWith(':')) continue;

    // Ignorar líneas de metadatos/encabezados de WhatsApp.
    if (WHATSAPP_NOISE_LINE_RE.test(line)) continue;

    // Recortar timestamps inline (ej. "GABO EXPRESS yesterday 6:32 PM" -> "GABO EXPRESS").
    line = line.replace(INLINE_TIMESTAMP_RE, '').trim();
    if (!line) continue;

    // Verificar si tras limpiar prefijos quedó un encabezado de WhatsApp (ej. "< Poll votes").
    if (WHATSAPP_NOISE_LINE_RE.test(cleanLeadingPrefixes(line))) continue;

    const segments = line.split(/[,;]+/);
    for (const segment of segments) {
      const parsed = extractNameAndLevel(segment, defaultLevel);
      if (parsed) {
        players.push(parsed);
      }
    }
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
