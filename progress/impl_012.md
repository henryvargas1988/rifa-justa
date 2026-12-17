# Implementación — feature 012

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/services/ocr.ts`, `app/src/services/ocr.test.ts` — añadidos `extractImageFromDataTransfer` y `readImageFromClipboard` con pruebas unitarias.
- `app/src/components/ParticipantInput.tsx`, `app/src/App.css` — soporte de `paste` global en pestaña "Desde foto", detección automática de imagen pegada en "Pegar lista", arrastrar/soltar y botón "Pegar imagen" (Clipboard API).
- `app/src/App.test.tsx`, `feature_list.json` — prueba de integración de pegado de imagen y registro de `012`.

## Verificación

Comando:

```text
./scripts/close-feature.sh 012
```

Resultado:

```text
Test Files  9 passed (9) / Tests  52 passed (52)
✓ built cleanly + PWA precache 12 entries
4 passed [Playwright mobile-chromium]
[OK] 012: in_progress -> done
```

## Acceptance

- [x] ocr.ts expone helpers para extraer imagen desde clipboardData y desde navigator.clipboard.read() con manejo explícito de errores
- [x] ParticipantInput permite pegar imagen con Cmd+V/Ctrl+V (en Desde foto o en Pegar lista), arrastrar/soltar y usar el botón Pegar imagen
- [x] Pruebas unitarias en Vitest y ./init.sh en verde
