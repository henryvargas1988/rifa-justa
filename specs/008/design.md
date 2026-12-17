# Diseño — feature 008

## Decisiones

- **Generación de múltiples opciones (`generateDrawOptions` en `teamBalancer.ts`):**
  - Ejecuta `drawBalancedTeams` `M` veces; para evitar opciones idénticas cuando hay permutaciones posibles, intenta hasta un máximo acotado de reintentos por opción comparando la firma de equipos ordenada.
- **Renderizador Canvas 2D (`app/src/services/imageExporter.ts`):**
  - Dibuja en un `<canvas>` de alta resolución (`scale = 2`) replicando el estilo de la referencia: fondo oscuro `#0b0d12`, contenedor redondeado `#1c2026` con encabezado centrado `OPCIÓN N`, columnas contrastadas (`EQUIPO 1` negro con tarjetas `#14171f` y texto blanco; `EQUIPO 2` blanco con tarjetas `#f8fafc` y texto `#0f172a`; y alternancia limpia si hay 3+ equipos), **sin mostrar niveles** en los nombres ni en los encabezados de equipo.
  - Exporta `image/png` (`toBlob(..., 'image/png')`) o `image/jpeg` (`toBlob(..., 'image/jpeg', 0.92)`).
  - *Alternativa descartada:* usar `html2canvas` o captura de DOM, porque añade peso externo, falla con fuentes/scroll en iOS Safari y puede filtrar datos de vista previa. Canvas 2D es determinístico, ligero y offline.
- **Texto compartido (`formatTeamsText.ts`):**
  - Actualizar para aceptar múltiples opciones (`OPCIÓN 1`, `OPCIÓN 2`, ...) y **omitir niveles y promedios**, dejando solo equipos y nombres.
- **Compartir (`shareOrDownloadImages`):**
  - Usa `navigator.canShare({ files })` + `navigator.share({ files, title })` cuando el navegador lo soporta (iOS Safari / Android Chrome), y descarga directa (`<a download>`) como fallback automático.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/src/domain/teamBalancer.ts` | modificar: añadir `generateDrawOptions` para `M >= 1` opciones |
| `app/src/domain/teamBalancer.test.ts` | modificar: tests unitarios de `generateDrawOptions` |
| `app/src/domain/formatTeamsText.ts` | modificar: soportar múltiples opciones y omitir niveles al compartir texto |
| `app/src/domain/formatTeamsText.test.ts` | modificar: verificar formato limpio sin niveles y multi-opción |
| `app/src/services/imageExporter.ts` | crear: layout y renderizado HTML5 Canvas (PNG/JPG, única o individuales) + compartir/descargar |
| `app/src/services/imageExporter.test.ts` | crear: tests unitarios de geometría/dimensiones y lógica de compartir/descargar |
| `app/src/components/TeamsResult.tsx` | modificar: mostrar `OPCIÓN 1..M`, selector PNG/JPG, botones combinada/individual/compartir |
| `app/src/App.tsx` | modificar: selector de cantidad de opciones (`optionCount >= 1`) |
| `app/src/App.css` | modificar: estilos de encabezados `OPCIÓN N` y barra de exportación/compartir |
| `app/src/App.test.tsx` | modificar: tests de integración multi-opción y texto sin niveles |
| `app/e2e/app_base.spec.ts` | modificar: recorrido E2E generando 2 opciones y verificando descarga/exportación sin errores |

## Contratos

- `generateDrawOptions({ players, teamCount, optionCount, rng? }): { ok: true; options: DrawOption[] } | { ok: false, error: string }`
- `renderOptionsToBlob(options: DrawOption[], format: 'png' | 'jpg'): Promise<Blob>`
