import { normalizePlayerKey } from './rosterMatcher';

export interface OcrTimedEntry {
  name: string;
  timestamp: string | null;
}

function stripLevelSuffix(name: string): string {
  return name.replace(/\s*\(\s*[1-5]\s*\)\s*$/, '').trim();
}

export function parseSortableTimestamp(timestamp: string | null): number | null {
  if (!timestamp) return null;
  const trimmed = timestamp.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (isoMatch) {
    const [, y, m, d, hh, mm] = isoMatch;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm));
  }
  const timeMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (timeMatch) {
    let hh = Number(timeMatch[1]);
    const mm = Number(timeMatch[2]);
    const meridiem = timeMatch[3]?.toUpperCase();
    if (meridiem === 'PM' && hh < 12) hh += 12;
    if (meridiem === 'AM' && hh === 12) hh = 0;
    return Date.UTC(1, 0, 2, hh, mm);
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function getBatchTimeBounds(batch: readonly OcrTimedEntry[]): { min: number; max: number } {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const entry of batch) {
    const t = parseSortableTimestamp(entry.timestamp);
    if (t !== null) {
      if (t < min) min = t;
      if (t > max) max = t;
    }
  }
  return {
    min,
    max: max === Number.NEGATIVE_INFINITY ? Number.POSITIVE_INFINITY : max,
  };
}

/**
 * Combina lotes de una o varias capturas de pantalla (ya ordenadas cronológicamente),
 * ordena primero la captura más antigua si comparten minuto en el borde,
 * deduplica solapamientos y ordena del registro más temprano al más reciente.
 */
export function mergeAndSortOcrBatches(
  batches: readonly (readonly OcrTimedEntry[])[],
): OcrTimedEntry[] {
  const orderedBatches = batches
    .map((batch, batchIndex) => ({
      batch,
      batchIndex,
      ...getBatchTimeBounds(batch),
    }))
    .sort((a, b) => {
      if (a.min !== b.min) return a.min - b.min;
      if (a.max !== b.max) return a.max - b.max;
      return a.batchIndex - b.batchIndex;
    })
    .flatMap((item) => item.batch);

  const byKey = new Map<string, { entry: OcrTimedEntry; firstIndex: number }>();

  orderedBatches.forEach((raw, index) => {
    const cleanName = raw.name.trim();
    if (!cleanName) return;

    const key = normalizePlayerKey(stripLevelSuffix(cleanName));
    if (!key) return;

    const normalized: OcrTimedEntry = {
      name: cleanName,
      timestamp: raw.timestamp?.trim() || null,
    };

    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { entry: normalized, firstIndex: index });
      return;
    }

    const prevTime = parseSortableTimestamp(prev.entry.timestamp);
    const nextTime = parseSortableTimestamp(normalized.timestamp);
    const mergedTimestamp =
      prevTime !== null && nextTime !== null
        ? nextTime < prevTime
          ? normalized.timestamp
          : prev.entry.timestamp
        : prev.entry.timestamp ?? normalized.timestamp;

    const prevHasLevel = /\(\s*[1-5]\s*\)\s*$/.test(prev.entry.name);
    const nextHasLevel = /\(\s*[1-5]\s*\)\s*$/.test(normalized.name);
    const mergedName = !prevHasLevel && nextHasLevel ? normalized.name : prev.entry.name;

    byKey.set(key, {
      entry: { name: mergedName, timestamp: mergedTimestamp },
      firstIndex: prev.firstIndex,
    });
  });

  return Array.from(byKey.values())
    .sort((a, b) => {
      const ta = parseSortableTimestamp(a.entry.timestamp);
      const tb = parseSortableTimestamp(b.entry.timestamp);
      if (ta !== null && tb !== null) {
        return ta !== tb ? ta - tb : a.firstIndex - b.firstIndex;
      }
      if (ta !== null) return -1;
      if (tb !== null) return 1;
      return a.firstIndex - b.firstIndex;
    })
    .map((item) => item.entry);
}

export function mergeAndSortOcrEntries(
  existing: readonly OcrTimedEntry[],
  incoming: readonly OcrTimedEntry[],
): OcrTimedEntry[] {
  return mergeAndSortOcrBatches([existing, incoming]);
}
