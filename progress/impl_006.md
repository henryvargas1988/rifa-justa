# Implementación — feature 006

**Carril:** sdd
**Estado al terminar este informe:** in_progress

## Archivos

- `app/package.json`, `app/package-lock.json` — añadida dependencia `tesseract.js`.
- `app/src/services/ocr.ts`, `app/src/services/ocr.test.ts` — servicio local `extractTextFromImage` con validación de tipo imagen, progreso traducido al español, manejo de errores explícito y `Tesseract.js` (`spa`).
- `app/src/components/ParticipantInput.tsx`, `app/src/App.css` — pestaña "Desde foto", barra de progreso y vista previa editable antes de importar.
- `app/src/App.test.tsx`, `app/e2e/app_base.spec.ts` — pruebas de integración y recorrido E2E en Playwright para validación de archivo e importación con revisión editable.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  6 passed (6) / Tests  28 passed (28)
✓ built in 852ms
2 passed (2.5s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
[OK] Entorno listo. Puedes trabajar.
```

## Acceptance

- [x] Permite seleccionar una imagen o tomar foto desde la UI y muestra progreso real del OCR local en español
- [x] Procesa el texto reconocido con el parser de listas y presenta una vista previa editable para corregir nombres antes de agregarlos
- [x] Maneja errores explícitos (archivo no imagen, imagen sin texto legible) sin bloquear la app
- [x] Recorrido de importación desde imagen de prueba verificado en navegador (Playwright Chromium móvil)
