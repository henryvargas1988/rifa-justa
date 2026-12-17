# Implementación — feature 011

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/domain/teamColors.ts`, `app/src/domain/teamColors.test.ts` — paleta curada de 8 colores de camiseta con contraste garantizado y defaults (`1: Negro`, `2: Blanco`, `3: Rojo`, `4: Azul`).
- `app/src/services/storage.ts` — añadido `loadTeamColors` y `saveTeamColors` en `localStorage`.
- `app/src/services/imageExporter.ts` — renderizado Canvas usando los colores personalizados por equipo.
- `app/src/components/TeamsResult.tsx`, `app/src/App.tsx`, `app/src/App.css` — botón colapsable "Colores" en la barra de resultados, swatches táctiles por equipo, botón restablecer y variables CSS en vivo.
- `app/src/App.test.tsx`, `feature_list.json` — prueba de integración de personalización/restablecimiento de colores y registro de `011`.

## Verificación

Comando:

```text
./scripts/close-feature.sh 011
```

Resultado:

```text
Test Files  9 passed (9) / Tests  49 passed (49)
✓ built cleanly + PWA precache 12 entries
4 passed [Playwright mobile-chromium]
[OK] 011: in_progress -> done
```

## Acceptance

- [x] teamColors.ts define paleta curada con defaults 1: Negro, 2: Blanco, 3: Rojo, 4: Azul y contraste garantizado
- [x] TeamsResult permite desplegar el selector de colores por equipo, cambiar colores en vivo y restablecer defaults
- [x] imageExporter.ts aplica los colores personalizados al renderizar PNG/JPG y storage.ts los persiste en localStorage
- [x] Pruebas unitarias y E2E en verde mediante ./init.sh
