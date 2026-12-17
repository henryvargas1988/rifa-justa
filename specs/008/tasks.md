# Tareas — feature 008

Pasos en orden. Cada paso es verificable. El implementador no añade pasos
de producto que no estén aquí; si falta uno, para y lo anota como bloqueo.

1. Añadir `generateDrawOptions` en `app/src/domain/teamBalancer.ts` y actualizar `app/src/domain/formatTeamsText.ts` (multi-opción y sin niveles), con sus tests en Vitest.
2. Crear `app/src/services/imageExporter.ts` (cálculo de layout, renderizado Canvas estilo referencia sin niveles, exportación PNG/JPG combinada o individual, y `shareOrDownloadFiles`) junto con `app/src/services/imageExporter.test.ts`.
3. Actualizar `App.tsx`, `TeamsResult.tsx` y `App.css` para elegir cantidad de opciones (`1+`), mostrar `OPCIÓN 1..M`, elegir PNG/JPG, descargar combinada o por separado y compartir.
4. Actualizar `app/src/App.test.tsx` y `app/e2e/app_base.spec.ts` para cubrir múltiples opciones, ausencia de niveles en exportación y descarga PNG/JPG sin errores de consola.
5. Ejecutar `./init.sh` y escribir `progress/impl_008.md`.
