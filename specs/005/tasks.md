# Tareas — feature 005

Pasos en orden. Cada paso es verificable. El implementador no añade pasos
de producto que no estén aquí; si falta uno, para y lo anota como bloqueo.

1. Crear `app/src/domain/formatTeamsText.ts` y `app/src/services/storage.ts` con pruebas unitarias en Vitest.
2. Crear los componentes `ParticipantInput.tsx`, `ParticipantList.tsx`, `TeamsResult.tsx` e integrarlos en `App.tsx` y `App.css`.
3. Ampliar `app/src/App.test.tsx` para cubrir alta manual, pegado de lista, edición, sorteo, re-sorteo, errores explícitos, copiado y persistencia.
4. Añadir recorrido completo en `app/e2e/` con Playwright (viewport móvil, cero errores de consola).
5. Ejecutar `./init.sh` y escribir `progress/impl_005.md`.
