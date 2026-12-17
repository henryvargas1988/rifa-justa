import { describe, expect, it, vi } from 'vitest';
import {
  handleOcrNamesRequest,
  parseVisionResponseText,
  type WorkersAiBinding,
} from './ocr-names';

function makeRequest(body: unknown): Request {
  return new Request('https://rifa-justa.pages.dev/api/ocr-names', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('parseVisionResponseText', () => {
  it('parsea arreglo JSON limpio o envuelto en markdown', () => {
    expect(parseVisionResponseText('```json\n["Gabo", "Walter (4)"]\n```')).toBe(
      'Gabo\nWalter (4)',
    );
  });
});

describe('handleOcrNamesRequest - cascada Gemini -> Workers AI -> fallback', () => {
  it('usa Gemini 2.5 Flash primero cuando hay GEMINI_API_KEY y responde OK', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '["Gabo", "Adrian"]' }] } }],
        }),
        { status: 200 },
      ),
    );
    const aiMock: WorkersAiBinding = { run: vi.fn() };

    const res = await handleOcrNamesRequest(
      makeRequest({ imageBase64: 'ZmFrZQ==', mimeType: 'image/jpeg' }),
      { GEMINI_API_KEY: 'test-key', AI: aiMock },
      fetchMock as unknown as typeof fetch,
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ ok: true, provider: 'gemini', text: 'Gabo\nAdrian' });
    expect(aiMock.run).not.toHaveBeenCalled();
  });

  it('cae a Cloudflare Workers AI cuando Gemini devuelve 429', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('rate limit', { status: 429 }));
    const aiMock: WorkersAiBinding = {
      run: vi.fn().mockResolvedValue({ response: '["Walter", "Betho"]' }),
    };

    const res = await handleOcrNamesRequest(
      makeRequest({ imageBase64: 'ZmFrZQ==', mimeType: 'image/jpeg' }),
      { GEMINI_API_KEY: 'test-key', AI: aiMock },
      fetchMock as unknown as typeof fetch,
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({
      ok: true,
      provider: 'workers-ai',
      text: 'Walter\nBetho',
      fallbackFrom: { gemini: 'HTTP 429 (gemini-3.5-flash-lite): rate limit' },
    });
  });

  it('devuelve 503 con fallback: true cuando ningún proveedor en nube está disponible', async () => {
    const res = await handleOcrNamesRequest(
      makeRequest({ imageBase64: 'ZmFrZQ==', mimeType: 'image/jpeg' }),
      {},
    );

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.fallback).toBe(true);
  });
});
