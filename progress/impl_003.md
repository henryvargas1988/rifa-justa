# Implementación — feature 003

**Carril:** sdd
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/domain/teamBalancer.ts` — algoritmo puro `drawBalancedTeams` con validaciones explícitas, barajado con `rng` inyectable, reparto greedy por menor suma acumulada y mejora local por intercambios 1-a-1.
- `app/src/domain/teamBalancer.test.ts` — 9 pruebas unitarias en Vitest cubriendo validaciones, diferencia máxima de 1 jugador, minimización de diferencia de nivel (`K=2` y `K=3`), cálculo de `totalLevel`/`averageLevel` y variación con distintas fuentes `rng`.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  2 passed (2) / Tests  10 passed (10)
✓ built in 786ms
1 passed (2.0s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
[OK] Entorno listo. Puedes trabajar.
```

## Acceptance

- [x] Reparte N participantes en K equipos (K >= 2) manteniendo tamaños parejos (diferencia máxima de 1 jugador)
- [x] Minimiza la diferencia de nivel total entre equipos y permite variar combinaciones al re-sortear cuando hay empates o permutaciones equivalentes
- [x] Rechaza entradas inválidas (menos jugadores que equipos, K < 2, niveles fuera de 1..5 o nombres vacíos) con errores explícitos
- [x] Todas las reglas y casos borde tienen tests unitarios en Vitest
