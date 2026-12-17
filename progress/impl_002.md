# Implementación — feature 002

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/package.json`, `app/package-lock.json`, `app/tsconfig.json`, `app/vite.config.ts` — configuración de React 19, TypeScript, Vite, Vitest y Playwright.
- `app/index.html`, `app/src/main.tsx`, `app/src/App.tsx`, `app/src/App.css`, `app/src/testSetup.ts` — aplicación base mobile-first `RifaJusta`.
- `app/src/App.test.tsx` — test unitario de renderizado base.
- `app/playwright.config.ts`, `app/e2e/app_base.spec.ts` — verificación E2E en Chromium headless (viewport móvil) comprobando título y cero errores de consola.
- `scripts/verify.sh` — script ejecutable que corre `npm test`, `npm run build` y `npm run test:e2e`.
- `docs/architecture.md`, `.gitignore`, `feature_list.json` — actualizada herramienta de recorrido a Playwright headless, ignorados artefactos de Playwright y registrada feature `008` en el backlog.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  1 passed (1) / Tests  1 passed (1)
✓ built in 768ms
1 passed (3.7s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
[OK] Entorno listo. Puedes trabajar.
```

## Acceptance

- [x] Existe `app/package.json` con React, TypeScript, Vite y Vitest configurados
- [x] Existe `scripts/verify.sh` ejecutable que corre los tests unitarios y el build de producción de `app/`
- [x] La app base renderiza en navegador sin errores de consola y muestra el título `RifaJusta`
- [x] `./init.sh` termina en verde ejecutando `scripts/verify.sh`
