# Implementación — feature 013

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/functions/api/ocr-names.ts`, `app/functions/api/ocr-names.test.ts` — Cloudflare Pages Function `/api/ocr-names` con cascada Nivel 1 (`Gemini 2.5 Flash`) → Nivel 2 (`Cloudflare Workers AI` `@cf/meta/llama-3.2-11b-vision-instruct`) → `503 fallback: true` cuando ninguno está disponible.
- `app/vite.config.ts` — incluido `functions/**/*.test.ts` en Vitest.
- `app/src/services/ocr.ts`, `app/src/services/ocr.test.ts` — compresión de imagen en Canvas (máx 1200 px JPEG) antes de consultar `/api/ocr-names` y fallback transparente a `Tesseract.js` local (Nivel 3).
- `app/src/components/ParticipantInput.tsx` — muestra discretamente el motor usado en la vista previa editable.
- `docs/deploy-cloudflare-pages.md` — documentados `GEMINI_API_KEY` y binding `AI` (Workers AI) en Cloudflare Pages.

## Verificación

Comando:

```text
./scripts/close-feature.sh 013
```

Resultado:

```text
Test Files  10 passed (10) / Tests  60 passed (60)
✓ built cleanly + PWA precache 12 entries
4 passed [Playwright mobile-chromium]
[OK] 013: in_progress -> done
```

## Acceptance

- [x] Existe app/functions/api/ocr-names.ts con cadena Gemini 2.5 Flash -> Cloudflare Workers AI y parser robusto de respuesta JSON
- [x] ocr.ts comprime la imagen en Canvas, consulta /api/ocr-names cuando hay red y cae transparentemente a Tesseract.js local si falla o está offline
- [x] Pruebas unitarias en Vitest cubren parseo de respuesta Vision, fallback en cascada y ./init.sh termina en verde
