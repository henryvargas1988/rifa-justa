# Tareas — feature 006

Pasos en orden. Cada paso es verificable. El implementador no añade pasos
de producto que no estén aquí; si falta uno, para y lo anota como bloqueo.

1. Instalar `tesseract.js` en `app/` y crear `app/src/services/ocr.ts` junto con `app/src/services/ocr.test.ts`.
2. Añadir la pestaña "Desde foto", indicador de progreso, manejo explícito de errores y vista previa editable en `app/src/components/ParticipantInput.tsx` (y estilos en `app/src/App.css`).
3. Añadir pruebas de integración en `app/src/App.test.tsx` para importación desde imagen, revisión editable y errores.
4. Añadir prueba E2E en `app/e2e/` generando/cargando una imagen PNG con nombres legibles en el input de archivo.
5. Ejecutar `./init.sh` y escribir `progress/impl_006.md`.
