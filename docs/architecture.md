# Arquitectura

ESTADO: definido

## Problema

Organizar equipos parejos para partidos o juegos casuales suele ser lento e injusto: las listas de jugadores llegan desordenadas por WhatsApp, notas o capturas de pantalla, y armar equipos a mano o al azar puro genera desbalance o discusiones.

## Usuarios

Organizadores y jugadores de deportes o juegos casuales en Latinoamérica (fútbol, básquet, voleibol, videojuegos, juegos de mesa) que usan principalmente su teléfono (iOS o Android) en español neutro, sin querer depender de cuentas, servidores ni suscripciones a tiendas en esta etapa.

## Fuera de alcance

1. Cuentas de usuario, autenticación, perfiles en la nube o sincronización multidispositivo en tiempo real.
2. Dependencia obligatoria de APIs de IA en la nube o backend propio para parsear listas, leer imágenes o sortear equipos.
3. Empaquetado nativo inmediato para App Store / Google Play (la arquitectura web/PWA queda preparada para envolver con Capacitor en una etapa posterior).

## Dirección de código

- Stack: TypeScript + React + Vite (PWA offline-first con Service Worker), desplegada en Cloudflare Pages (`https://rifa-justa.pages.dev`); OCR híbrido en 3 niveles (`/api/ocr-names` con `Gemini 3.5 Flash-Lite` → `Cloudflare Workers AI` → respaldo offline con `Tesseract.js` en WebAssembly), exportación Canvas PNG/JPG y persistencia local (`localStorage`).
- Directorio de código: `app/` (`app/src/` para código fuente de la aplicación, separado de los scripts del arnés).
- Directorio de tests: `app/src/**/__tests__/` o archivos `*.test.ts(x)` ejecutados con Vitest.
- Comando de verificación: `./init.sh` (delegará en `scripts/verify.sh` una vez que exista `app/`).
- Interfaz: hay (aplicación web móvil-first / PWA). Herramienta del recorrido de usuario: Playwright (Chromium headless con viewport móvil en `app/e2e/`).

## Qué significa hacer un buen trabajo

- El cambio cabe en la feature que está `in_progress`.
- La lógica de dominio (parser de texto, algoritmo de sorteo balanceado, validaciones) es pura, determinística y tiene pruebas unitarias reales que fallan si se rompe.
- La app funciona offline en iOS Safari como PWA tras la carga inicial, en español neutro, con revisión editable obligatoria tras pegado masivo o OCR.
- Las dependencias nuevas se justifican en la feature, no se añaden de paso.

## Flujo de datos

```text
[Entrada: manual | texto/lista pegada | imagen/foto]
        │
        ▼
[Parser local determinístico  ó  OCR híbrido multi-imagen (/api/ocr-names con orden por hora + Tesseract.js)]
        │
        ▼
[Lista editable de participantes: (nombre, nivel 1..5)] ◄──► [Persistencia local (localStorage / IndexedDB)]
        │
        ▼
[Algoritmo de sorteo equilibrado (N >= 2 equipos, aleatoriedad controlada)]
        │
        ▼
[Vista de equipos generados: balance, re-sortear, copiar/compartir texto]
```
