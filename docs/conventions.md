# Convenciones

Stack: **TypeScript + React + Vite (PWA)**, pruebas unitarias con **Vitest**, OCR local en navegador con **Tesseract.js** (WebAssembly) y despliegue estático en **Cloudflare Pages**.

## Dónde vive el código

- Toda la aplicación vive dentro de `app/` (con su propio `app/package.json`), separada de la raíz del arnés (`scripts/`, `docs/`, `progress/`, `specs/`).
- Estructura esperada dentro de `app/src/`:
  - `domain/` — lógica pura de negocio sin dependencias de React ni del DOM (algoritmo de sorteo, parser de listas, validaciones).
  - `services/` — integraciones del navegador (OCR local con `Tesseract.js`, persistencia en `localStorage`/`IndexedDB`, registro PWA).
  - `components/` — componentes de interfaz móvil-first en español neutro.
  - `*.test.ts(x)` — pruebas unitarias junto al módulo o en `__tests__/`.

## Reglas de código y manejo de errores

- Sigue el estilo del código que ya existe en `app/src/`.
- Un cambio, una feature. No mezcles refactors oportunistas.
- Los errores que el llamador o el usuario pueden provocar (listas vacías, menos participantes que equipos, archivo no válido, fallo de OCR) se reportan de forma explícita mediante tipos de resultado o excepciones capturadas y mostradas en la UI en español neutro con un mensaje accionable. Nunca los tragues ni los conviertas en un éxito silencioso.
- Nada de secretos en el repositorio. Usa `.env` local y documenta las claves vacías en `.env.example` si el producto las necesita.
- Los nombres de archivos y de tests describen el comportamiento, no el momento en que se escribieron (`team_balancer.test.ts` / `rejects_more_teams_than_players`, no `test_1`).
- No dejes `console.log` de depuración, ni TODOs sin la feature a la que pertenecen.

## Specs (solo carril sdd)

Los requisitos de `specs/<id>/requirements.md` usan EARS, una frase por criterio comprobable:

- `THE SYSTEM SHALL <respuesta>`
- `WHEN <disparador> THE SYSTEM SHALL <respuesta>`
- `WHILE <estado> THE SYSTEM SHALL <respuesta>`
- `IF <condición no deseada> THEN THE SYSTEM SHALL <respuesta>`
- `WHERE <opción> THE SYSTEM SHALL <respuesta>`

Cada requisito debe poder convertirse en un caso de prueba sin inventar comportamiento extra.
