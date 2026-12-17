export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface OcrFunctionEnv {
  GEMINI_API_KEY?: string;
  AI?: WorkersAiBinding;
}

export interface PagesPostContext {
  request: Request;
  env: OcrFunctionEnv;
}

export interface OcrDetectedEntry {
  name: string;
  timestamp: string | null;
}

export const VISION_PROMPT =
  'Extrae los nombres de las personas o jugadores que aparecen en esta imagen junto con su fecha/hora de registro si es visible. ' +
  'Reglas estrictas: ' +
  '1) Responde SOLO con un arreglo JSON de objetos con esta forma: [{"name": "Gabo", "timestamp": "2026-11-11T10:03"}, {"name": "Walter (4)", "timestamp": null}]. ' +
  '2) Si un contacto no guardado muestra un alias (~nombre...) y su teléfono debajo (+506...), incluye SOLO el alias en "name" y NO repitas el teléfono. ' +
  '3) Si junto al nombre hay una fecha y/o hora (ej. "11/11/26 9:58 AM", "2/12/26 6:34 PM", "Yesterday at 9:10 AM", "Today 8:00 AM", "10:15 AM"), convierte "timestamp" a formato 24h ordenable "YYYY-MM-DDTHH:MM" (si solo dice Yesterday/Ayer usa "0001-01-01THH:MM"; si dice Today/Hoy o solo trae hora usa "0001-01-02THH:MM"). Si no hay fecha ni hora junto al nombre, usa null. ' +
  '4) Ignora encabezados (Poll votes, Me apunto, 11 votes, Jugador), barras de estado (LIBERTY, hora superior del teléfono, 76%) y avatares. ' +
  '5) Si junto a un nombre hay explícitamente un nivel del 1 al 5, consérvalo como "Nombre (N)". ' +
  '6) No agregues explicaciones ni texto fuera del JSON.';

function parseSortableTimestamp(timestamp: string | null): number | null {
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

export function sortOcrEntriesByTime(entries: readonly OcrDetectedEntry[]): OcrDetectedEntry[] {
  return entries
    .map((entry, index) => ({
      entry,
      index,
      time: parseSortableTimestamp(entry.timestamp),
    }))
    .sort((a, b) => {
      if (a.time !== null && b.time !== null) {
        // WhatsApp ordena de más reciente arriba a más antiguo abajo:
        // ante empate en el mismo minuto, el de más abajo se apuntó primero.
        return a.time !== b.time ? a.time - b.time : b.index - a.index;
      }
      if (a.time !== null) return -1;
      if (b.time !== null) return 1;
      return a.index - b.index;
    })
    .map((item) => item.entry);
}

export function parseVisionEntries(raw: string): OcrDetectedEntry[] | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return null;

  const tryParseArray = (candidate: string): OcrDetectedEntry[] | null => {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (!Array.isArray(parsed)) return null;

      const entries: OcrDetectedEntry[] = [];
      for (const item of parsed) {
        if (typeof item === 'string') {
          const name = item.trim();
          if (name) entries.push({ name, timestamp: null });
        } else if (item && typeof item === 'object') {
          const record = item as { name?: unknown; timestamp?: unknown };
          const name = typeof record.name === 'string' ? record.name.trim() : '';
          if (!name) continue;
          const timestamp =
            typeof record.timestamp === 'string' && record.timestamp.trim()
              ? record.timestamp.trim()
              : null;
          entries.push({ name, timestamp });
        }
      }

      return entries.length > 0 ? sortOcrEntriesByTime(entries) : null;
    } catch {
      return null;
    }
  };

  const direct = tryParseArray(cleaned);
  if (direct) return direct;

  const bracketMatch = cleaned.match(/\[[\s\S]*\]/);
  if (bracketMatch) {
    const extracted = tryParseArray(bracketMatch[0]);
    if (extracted) return extracted;
  }

  return null;
}

export function parseVisionResponseText(raw: string): string | null {
  const entries = parseVisionEntries(raw);
  if (entries) return entries.map((e) => e.name).join('\n');

  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return cleaned || null;
}

export interface ProviderResult {
  text: string | null;
  entries?: OcrDetectedEntry[];
  reason?: string;
}

export async function runGeminiVision(
  imageBase64: string,
  mimeType: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ProviderResult> {
  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  let lastReason = 'Sin respuesta de Gemini';

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: VISION_PROMPT },
              { inlineData: { mimeType, data: imageBase64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      lastReason = `HTTP ${res.status} (${model}): ${errBody.slice(0, 180)}`;
      if (res.status === 404) continue;
      return { text: null, reason: lastReason };
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const entries = parseVisionEntries(rawText);
    if (entries) {
      return { text: entries.map((e) => e.name).join('\n'), entries };
    }
    const parsed = parseVisionResponseText(rawText);
    if (parsed) return { text: parsed };
    lastReason = `Respuesta vacía de ${model}`;
  }

  return { text: null, reason: lastReason };
}

function extractWorkersAiText(rawResult: unknown): string {
  if (typeof rawResult === 'string') return rawResult;
  if (!rawResult || typeof rawResult !== 'object') return '';

  const obj = rawResult as {
    response?: unknown;
    choices?: Array<{ message?: { content?: unknown } }>;
  };

  if (typeof obj.response === 'string') return obj.response;
  const choiceContent = obj.choices?.[0]?.message?.content;
  if (typeof choiceContent === 'string') return choiceContent;
  return '';
}

export async function runWorkersAiVision(
  imageBase64: string,
  mimeType: string,
  ai: WorkersAiBinding,
): Promise<ProviderResult> {
  const model = '@cf/meta/llama-3.2-11b-vision-instruct';
  const input = {
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: VISION_PROMPT },
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${imageBase64}` },
          },
        ],
      },
    ],
    max_tokens: 512,
  };

  const invoke = async (): Promise<unknown> => ai.run(model, input);

  let rawResult: unknown;
  try {
    rawResult = await invoke();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/agree|license/i.test(msg)) {
      await ai.run(model, { prompt: 'agree' });
      rawResult = await invoke();
    } else {
      return { text: null, reason: msg.slice(0, 180) };
    }
  }

  const responseText = extractWorkersAiText(rawResult);
  const entries = parseVisionEntries(responseText);
  if (entries) {
    return { text: entries.map((e) => e.name).join('\n'), entries };
  }
  const parsed = parseVisionResponseText(responseText);
  return parsed
    ? { text: parsed }
    : { text: null, reason: `Sin texto útil (${JSON.stringify(rawResult).slice(0, 140)})` };
}

export async function handleOcrNamesRequest(
  request: Request,
  env: OcrFunctionEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  let body: { imageBase64?: unknown; mimeType?: unknown };
  try {
    body = (await request.json()) as { imageBase64?: unknown; mimeType?: unknown };
  } catch {
    return Response.json(
      { ok: false, fallback: false, error: 'Cuerpo JSON inválido.' },
      { status: 400 },
    );
  }

  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';

  if (!imageBase64 || !mimeType.startsWith('image/') || imageBase64.length > 4_500_000) {
    return Response.json(
      { ok: false, fallback: false, error: 'Imagen o formato inválido.' },
      { status: 400 },
    );
  }

  const reasons: Record<string, string> = {};

  // Nivel 1: Gemini 2.5 Flash
  if (env.GEMINI_API_KEY) {
    try {
      const gemini = await runGeminiVision(
        imageBase64,
        mimeType,
        env.GEMINI_API_KEY,
        fetchImpl,
      );
      if (gemini.text) {
        return Response.json({
          ok: true,
          provider: 'gemini',
          text: gemini.text,
          ...(gemini.entries ? { entries: gemini.entries } : {}),
        });
      }
      reasons.gemini = gemini.reason ?? 'Sin resultado';
    } catch (err) {
      reasons.gemini = err instanceof Error ? err.message : String(err);
    }
  } else {
    reasons.gemini = 'GEMINI_API_KEY no configurada';
  }

  // Nivel 2: Cloudflare Workers AI
  if (env.AI) {
    try {
      const cf = await runWorkersAiVision(imageBase64, mimeType, env.AI);
      if (cf.text) {
        return Response.json({
          ok: true,
          provider: 'workers-ai',
          text: cf.text,
          ...(cf.entries ? { entries: cf.entries } : {}),
          ...(Object.keys(reasons).length > 0 ? { fallbackFrom: reasons } : {}),
        });
      }
      reasons.workersAi = cf.reason ?? 'Sin resultado';
    } catch (err) {
      reasons.workersAi = err instanceof Error ? err.message : String(err);
    }
  } else {
    reasons.workersAi = 'Binding AI no configurado';
  }

  return Response.json(
    { ok: false, fallback: true, error: 'OCR en nube no disponible.', reasons },
    { status: 503 },
  );
}

export async function onRequestPost(context: PagesPostContext): Promise<Response> {
  return handleOcrNamesRequest(context.request, context.env);
}
