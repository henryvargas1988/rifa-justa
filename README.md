# RifaJusta

PWA en español neutro para armar y sortear equipos equilibrados de forma rápida y justa.

- **Producción:** https://rifa-justa.pages.dev
- **Stack:** React 19 + TypeScript + Vite (PWA offline) + Cloudflare Pages Functions
- **Documentación clave:**
  - [Arquitectura](docs/architecture.md)
  - [Convenciones](docs/conventions.md)
  - [Despliegue en Cloudflare Pages](docs/deploy-cloudflare-pages.md)
  - [Cómo opera el arnés](docs/harness.md)

## Funcionalidades principales

- **Entrada flexible:** alta manual (y alta rápida al pie de la lista), pegado masivo de listas (WhatsApp, notas, comas, niveles `1..5`) e importación multi-imagen desde foto (1 o varias capturas combinadas, cámara, arrastrar/soltar, `Cmd+V` en desktop y pegado táctil en iOS), con numeración lateral, deduplicación automática y botón **`Copiar texto`** (lista numerada sin niveles).
- **OCR híbrido en 3 niveles:** `Gemini 3.5 Flash-Lite` → `Cloudflare Workers AI` (`@cf/meta/llama-3.2-11b-vision-instruct`) → respaldo offline `Tesseract.js` local, ordenando por fecha/hora de registro (más temprano primero) y deduplicando solapamientos entre capturas, siempre con vista previa editable.
- **Catálogo reutilizable:** recuerda nombres y niveles entre partidos (`localStorage`), autocompleta niveles al importar y muestra chips de habituales disponibles.
- **Sorteo multi-opción y exportación:** genera 1 o más opciones equilibradas, personaliza colores por equipo (defaults: Negro, Blanco, Rojo, Azul), oculta niveles al compartir/exportar y genera imágenes PNG/JPG (combinada o por separado) con `Web Share API`.

## Desarrollo y verificación

```bash
# Verificar arnés, 72 tests Vitest, build PWA y 4 tests E2E Playwright
./init.sh

# Servidor de desarrollo local
cd app && npm run dev -- --host
```
