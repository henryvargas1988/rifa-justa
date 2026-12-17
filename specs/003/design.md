# Diseño — feature 003

## Decisiones

- **Algoritmo híbrido (aleatorización por nivel + greedy balanceado + búsqueda local de intercambios 1-a-1):**
  - Se barajan los participantes dentro de un mismo nivel (usando `rng` inyectable, por defecto `Math.random`), se ordenan de mayor a menor nivel y se asignan inicialmente por turno al equipo elegible con menor suma acumulada (respetando el tope máximo de tamaño `ceil(N/K)` y mínimo `floor(N/K)`).
  - Luego se ejecuta una pasada de mejora local (swaps 1-a-1 entre pares de equipos que reduzcan estrictamente la diferencia `maxSum - minSum` o la varianza entre sumas).
  - *Alternativa descartada:* fuerza bruta / backtracking exacto sobre todas las particiones, porque escala exponencialmente si se ingresan 20–30+ jugadores; el enfoque greedy + swaps es O(N²) en sub-milisegundos y casi siempre óptimo para niveles discretos 1..5.
- **Resultado tipado (`DrawResult`) o error explícito (`TeamBalancerError` / resultado discriminado):** Se usa un tipo discriminado `{ ok: true, teams, maxLevelDiff } | { ok: false, error }` (o función pura con validación previa) para que el llamador maneje errores sin excepciones ocultas.
- **RNG inyectable:** Permite pruebas 100% deterministas en Vitest y verificar que distintas semillas producen combinaciones válidas diferentes cuando hay empates.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/src/domain/teamBalancer.ts` | crear: tipos (`Player`, `TeamResult`, `DrawOptions`, `DrawOutcome`), validaciones y función `drawBalancedTeams` |
| `app/src/domain/teamBalancer.test.ts` | crear: suite de pruebas unitarias en Vitest cubriendo todos los requisitos EARS y casos borde |

## Contratos

- Entrada:
  - `players`: `Array<{ id?: string; name: string; level: number }>`
  - `teamCount`: `number` (entero `>= 2`)
  - `rng?: () => number` (opcional, retorna `[0, 1)`)
- Salida exitosa (`ok: true`):
  - `teams`: arreglo de `teamCount` equipos, cada uno con `index` (1..K), `players`, `totalLevel`, `averageLevel`
  - `maxLevelDiff`: diferencia entre la mayor y menor `totalLevel` de los equipos
- Salida de error (`ok: false`):
  - `error`: mensaje claro en español neutro explicando la causa (ej. menos de 2 equipos, menos jugadores que equipos, nombre vacío, nivel inválido).
