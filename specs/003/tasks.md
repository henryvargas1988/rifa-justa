# Tareas — feature 003

Pasos en orden. Cada paso es verificable. El implementador no añade pasos
de producto que no estén aquí; si falta uno, para y lo anota como bloqueo.

1. Crear `app/src/domain/teamBalancer.test.ts` con los tests que fallan para validaciones de entrada (`K < 2`, `K` no entero, `N < K`, nombre vacío, nivel fuera de `1..5`).
2. Crear `app/src/domain/teamBalancer.ts` con los tipos y validaciones hasta poner en verde esos tests.
3. Añadir en `app/src/domain/teamBalancer.test.ts` los tests para reparto de `N` en `K` equipos (tamaños con diferencia máxima 1, sin duplicados/omisiones), minimización de diferencia de nivel (incluyendo casos asimétricos y `K > 2`), cálculo de `totalLevel`/`averageLevel` y variación con distintas fuentes `rng`.
4. Implementar el algoritmo de reparto equilibrado + mejora local por intercambios en `app/src/domain/teamBalancer.ts` hasta poner todos los tests en verde.
5. Ejecutar `./init.sh` y escribir `progress/impl_003.md`.
