# Implementación — feature 009

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/services/ocr.ts` — añadido `normalizeOcrPixels` y `preprocessImageForOcr` (detección automática de imágenes en modo oscuro, inversión, escala de grises, contraste y escalado 2x).
- `app/src/services/ocr.test.ts` — prueba unitaria para `normalizeOcrPixels` en modo oscuro y fondo claro.
- `app/src/domain/textListParser.ts` — filtrado de timestamps/metadatos de WhatsApp (`Yesterday at...`, `Today at...`, `Ayer/Hoy a las...`), limpieza de `~` y artefactos de avatares, y conservación de teléfonos internacionales con `+`.
- `app/src/domain/textListParser.test.ts` — prueba unitaria con la salida real reportada de WhatsApp.
- `feature_list.json` — añadida feature `009`.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  6 passed (6) / Tests  30 passed (30)
✓ built in 928ms
3 passed (2.9s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
```

## Acceptance

- [x] ocr.ts preprocesa imágenes oscuras (inversión + escala de grises/contraste) antes de reconocer texto cuando Canvas está disponible
- [x] textListParser.ts filtra líneas de timestamps/metadatos de WhatsApp (Yesterday at, Today at, Ayer/Hoy a las) y limpia prefijos como ~ o basura de avatares
- [x] Pruebas unitarias reales en Vitest cubren la salida sucia de WhatsApp y el preprocesamiento
- [x] ./init.sh termina en verde
