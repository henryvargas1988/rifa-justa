# Requisitos — feature 008

Una frase EARS por criterio. Cada frase debe poder convertirse en un test
sin añadir comportamiento que no esté escrito.

## Requisitos

- WHEN el usuario configura la cantidad de opciones (`M >= 1`, por defecto `1`) y pulsa sortear THE SYSTEM SHALL generar `M` opciones de sorteo equilibrado (`OPCIÓN 1`..`OPCIÓN M`) procurando combinaciones distintas cuando existan variantes válidas.
- WHILE se visualizan los resultados en pantalla THE SYSTEM SHALL mostrar cada opción (`OPCIÓN 1`, `OPCIÓN 2`, ...) con el estilo de tarjetas contrastadas por equipo y permitir ver las métricas de balance solo como vista previa para el organizador.
- WHEN el usuario exporta o comparte la imagen (combinada o individual) o copia el texto formateado THE SYSTEM SHALL omitir por completo el nivel individual de cada jugador y las métricas numéricas de nivel/promedio, mostrando únicamente opciones, equipos y nombres.
- WHEN el usuario selecciona formato `PNG` o `JPG` y elige exportar todas las opciones en una sola imagen THE SYSTEM SHALL renderizar mediante HTML5 Canvas un archivo único con todas las opciones apiladas verticalmente y descargarlo.
- WHEN el usuario elige exportar imágenes independientes por opción (globalmente o desde una opción individual) THE SYSTEM SHALL generar y descargar una imagen `PNG` o `JPG` por cada opción seleccionada.
- WHEN el usuario pulsa el botón "Compartir" THE SYSTEM SHALL invocar `navigator.share` con el archivo de imagen generado (o múltiples archivos si exporta por separado) y usar descarga directa como respaldo si el navegador no soporta compartir archivos.

## Fuera de esta feature

- Edición manual drag-and-drop de jugadores entre equipos después del sorteo.
- Almacenamiento en la nube o historial remoto de imágenes generadas.
