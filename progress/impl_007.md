# Implementación — feature 007

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/package.json`, `app/package-lock.json` — añadida dependencia de desarrollo `vite-plugin-pwa`.
- `app/public/pwa-192x192.png`, `app/public/pwa-512x512.png`, `app/public/apple-touch-icon.png` — iconos PNG generados para PWA e iOS.
- `app/vite.config.ts` — configurado `VitePWA` generando `manifest.webmanifest`, `sw.js` con precache offline y caché para assets de Tesseract.
- `app/index.html` — añadidos meta tags `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`, `theme-color`, `viewport-fit=cover` y `apple-touch-icon`.
- `app/e2e/app_base.spec.ts` — prueba E2E verificando `manifest.webmanifest`, meta tags iOS y registro activo del Service Worker.
- `docs/deploy-cloudflare-pages.md` — guía de despliegue estático en Cloudflare Pages (`app/dist`) e instalación en iOS Safari.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  6 passed (6) / Tests  28 passed (28)
PWA v2.0.0: precache 12 entries, dist/sw.js + dist/manifest.webmanifest
3 passed (3.3s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
```

## Acceptance

- [x] El build genera manifest.webmanifest válido, iconos y Service Worker que cachea la app para funcionar offline
- [x] Incluye meta tags apple-mobile-web-app-capable y viewport adecuados para iOS Safari
- [x] Documenta el despliegue estático en Cloudflare Pages (directorio app/dist) y pasa ./init.sh en verde
