# Tareas — feature 004

Pasos en orden. Cada paso es verificable. El implementador no añade pasos
de producto que no estén aquí; si falta uno, para y lo anota como bloqueo.

1. Crear `app/src/domain/textListParser.test.ts` con tests que fallen para validación de `defaultLevel`, texto vacío/ruido y extracción básica por saltos de línea, comas y punto y coma.
2. Crear `app/src/domain/textListParser.ts` con la estructura y lógica base hasta poner en verde esos tests.
3. Añadir tests en `app/src/domain/textListParser.test.ts` para numeración (`1.`, `2)`, `3 -`), viñetas/emojis, encabezados terminados en `:`, y niveles opcionales (`Nombre 4`, `Nombre (4)`, `Nombre [4]`, `Nombre - 4`, `Nombre: 4`).
4. Completar `app/src/domain/textListParser.ts` hasta poner todos los tests en verde.
5. Ejecutar `./init.sh` y escribir `progress/impl_004.md`.
