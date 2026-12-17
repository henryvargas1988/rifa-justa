# Implementación — feature 008

**Carril:** sdd
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/domain/teamBalancer.ts`, `app/src/domain/teamBalancer.test.ts` — añadido `generateDrawOptions` para generar 1 o varias opciones procurando combinaciones distintas.
- `app/src/domain/formatTeamsText.ts`, `app/src/domain/formatTeamsText.test.ts` — actualizado `formatOptionsText` para múltiples opciones (`OPCIÓN 1..M`) omitiendo por completo niveles y promedios.
- `app/src/services/imageExporter.ts`, `app/src/services/imageExporter.test.ts` — cálculo de layout, renderizado HTML5 Canvas 2x con estilo de tarjetas contrastadas sin niveles, exportación PNG/JPG (combinada o por separado) y `shareOrDownloadFiles` (Web Share API con respaldo de descarga).
- `app/src/components/TeamsResult.tsx`, `app/src/App.tsx`, `app/src/App.css` — selector de cantidad de opciones, toggle "Mostrar niveles (solo vista previa)", selector PNG/JPG, botones de compartir y descarga combinada/individual.
- `app/src/App.test.tsx`, `app/e2e/app_base.spec.ts` — pruebas de integración multi-opción/sin niveles y recorrido E2E de exportación JPG combinada.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  7 passed (7) / Tests  39 passed (39)
✓ built in 895ms
4 passed (3.1s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
```

## Acceptance

- [x] Permite elegir cuántas opciones generar (1 o más) y las muestra con el estilo de tarjetas contrastadas por equipo
- [x] Permite descargar en PNG o JPG ya sea una imagen única con todas las opciones o imágenes independientes por opción
- [x] Incluye botón de compartir usando Web Share API (con respaldo de descarga si el navegador no soporta compartir archivos)
- [x] Pruebas unitarias de generación/formato y recorrido E2E verificando exportación sin errores de consola
