# Requisitos — feature 003

Una frase EARS por criterio. Cada frase debe poder convertirse en un test
sin añadir comportamiento que no esté escrito.

## Requisitos

- WHEN se solicita sortear `N` participantes válidos en `K` equipos (`K >= 2` y `N >= K`) THE SYSTEM SHALL asignar cada participante exactamente a un equipo sin duplicados ni omisiones.
- WHEN `N` participantes se reparten en `K` equipos THE SYSTEM SHALL garantizar que la diferencia de cantidad de jugadores entre el equipo más grande y el más pequeño sea como máximo `1`.
- WHEN existen participantes con distintos niveles (`1` a `5`) THE SYSTEM SHALL repartirlos minimizando la diferencia entre la suma total de niveles del equipo más fuerte y el más débil (dentro de la restricción de tamaños parejos).
- WHEN existen empates de nivel o múltiples asignaciones igualmente equilibradas y se ejecuta el sorteo con distinta fuente aleatoria (`rng`) THE SYSTEM SHALL poder producir combinaciones distintas entre sorteos manteniendo el equilibrio.
- WHEN se retorna el resultado del sorteo THE SYSTEM SHALL incluir para cada equipo su índice/nombre base, la lista de jugadores asignados, la suma total de niveles y el promedio de nivel.
- IF `K < 2` o `K` no es un entero THEN THE SYSTEM SHALL devolver un error explícito indicando que se requieren al menos 2 equipos.
- IF la cantidad de participantes `N` es menor que `K` THEN THE SYSTEM SHALL devolver un error explícito indicando que no hay suficientes participantes para esa cantidad de equipos.
- IF algún participante tiene nombre vacío (o solo espacios) o un nivel fuera del rango entero `1..5` THEN THE SYSTEM SHALL devolver un error explícito indicando el problema sin ejecutar el sorteo.

## Fuera de esta feature

- Interfaz gráfica (UI), persistencia en `localStorage` y parseo de texto o imágenes.
- Generación de múltiples opciones simultáneas y exportación a imagen PNG/JPG (corresponde a `008`).
