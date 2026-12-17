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

export const VISION_PROMPT =
  'Extrae únicamente los nombres de las personas o jugadores que aparecen en esta imagen. ' +
  'Reglas estrictas: ' +
  '1) Responde SOLO con un arreglo JSON de strings, por ejemplo ["Gabo", "Walter (4)", "Adrian"]. ' +
  '2) Si un contacto no guardado muestra un alias (~nombre...) y su teléfono debajo (+506...), incluye SOLO el alias y NO repitas el teléfono. ' +
  '3) Ignora fechas, horas (Yesterday, 9:10 AM, 2/12/26), encabezados (Poll votes, Me apunto, 10 votes, Jugador), barras de estado (LIBERTY, 76%) y avatares. ' +
  '4) Si junto a un nombre hay explícitamente un nivel del 1 al 5, consérvalo como "Nombre (N)". ' +
  '5) No agregues explicaciones ni texto fuera del JSON.';

export function parseVisionResponseText(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return null;

  const tryParseArray = (candidate: string): string | null => {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (Array.isArray(parsed)) {
        const items = parsed
          .filter((item): item is string => typeof item === 'string')
          .map((s) => s.trim())
          .filter(Boolean);
        return items.length > 0 ? items.join('\n') : null;
      }
    } catch {
      return null;
    }
    return null;
  };

  const direct = tryParseArray(cleaned);
  if (direct) return direct;

  const bracketMatch = cleaned.match(/\[[\s\S]*\]/);
  if (bracketMatch) {
    const extracted = tryParseArray(bracketMatch[0]);
    if (extracted) return extracted;
  }

  return cleaned;
}

export async function runGeminiVision(
  imageBase64: string,
  mimeType: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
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

  if (!res.ok) return null;
  const payload = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return parseVisionResponseText(rawText);
}

export async function runWorkersAiVision(
  imageBase64: string,
  mimeType: string,
  ai: WorkersAiBinding,
): Promise<string | null> {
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
      return null;
    }
  }

  const responseText =
    typeof rawResult === 'string'
      ? rawResult
      : typeof (rawResult as { response?: unknown })?.response === 'string'
        ? (rawResult as { response: string }).response
        : '';

  return parseVisionResponseText(responseText);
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

  // Nivel 1: Gemini 2.5 Flash
  if (env.GEMINI_API_KEY) {
    try {
      const geminiText = await runGeminiVision(
        imageBase64,
        mimeType,
        env.GEMINI_API_KEY,
        fetchImpl,
      );
      if (geminiText) {
        return Response.json({ ok: true, provider: 'gemini', text: geminiText });
      }
    } catch {
      // Continúa al Nivel 2
    }
  }

  // Nivel 2: Cloudflare Workers AI
  if (env.AI) {
    try {
      const cfText = await runWorkersAiVision(imageBase64, mimeType, env.AI);
      if (cfText) {
        return Response.json({ ok: true, provider: 'workers-ai', text: cfText });
      }
    } catch {
      // Continúa al Nivel 3 en cliente
    }
  }

  return Response.json(
    { ok: false, fallback: true, error: 'OCR en nube no disponible.' },
    { status: 503 },
  );
}

export async function onRequestPost(context: PagesPostContext): Promise<Response> {
  return handleOcrNamesRequest(context.request, context.env);
}
