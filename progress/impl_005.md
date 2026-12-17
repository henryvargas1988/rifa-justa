# Implementación — feature 005

**Carril:** sdd
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/domain/formatTeamsText.ts`, `app/src/domain/formatTeamsText.test.ts` — formateo de equipos sorteados a texto plano para compartir.
- `app/src/services/storage.ts`, `app/src/services/storage.test.ts` — persistencia segura de participantes y cantidad de equipos en `localStorage`.
- `app/src/components/ParticipantInput.tsx` — entrada manual y pegado masivo de listas con `parseParticipantsText`.
- `app/src/components/ParticipantList.tsx` — lista editable (nombre, nivel 1–5, eliminar individual y limpiar lista).
- `app/src/components/TeamsResult.tsx` — tarjetas contrastadas por equipo con métricas y copia al portapapeles.
- `app/src/App.tsx`, `app/src/App.css` — flujo principal mobile-first en español neutro, selector de equipos, sorteo/re-sorteo y errores explícitos.
- `app/src/App.test.tsx` — 3 pruebas de integración en React Testing Library.
- `app/e2e/app_base.spec.ts` — recorrido E2E completo en Playwright (`mobile-chromium`) sin errores de consola.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  5 passed (5) / Tests  23 passed (23)
✓ built in 819ms
1 passed (2.1s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
[OK] Entorno listo. Puedes trabajar.
```

## Acceptance

- [x] Permite agregar jugadores manualmente, pegar una lista de texto para importarlos y editar nombre o nivel (1-5) de cada uno antes de sortear
- [x] Permite elegir cantidad de equipos (>= 2), ejecutar el sorteo, ver los equipos con su nivel total/promedio y re-sortear manteniendo la lista
- [x] Permite copiar el resultado formateado al portapapeles para compartir por WhatsApp y guarda la lista en localStorage
- [x] Recorrido completo verificado en navegador (Playwright Chromium móvil) sin errores de consola
