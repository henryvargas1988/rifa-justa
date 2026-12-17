# Implementación — feature 004

**Carril:** sdd
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/domain/textListParser.ts` — parser determinístico `parseParticipantsText` con soporte para saltos de línea, comas, punto y coma, numeraciones, viñetas/emojis, encabezados terminados en `:` y niveles opcionales `1..5`.
- `app/src/domain/textListParser.test.ts` — 7 pruebas unitarias en Vitest cubriendo validaciones, formatos de lista, niveles opcionales, encabezados y duplicados explícitos.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  3 passed (3) / Tests  17 passed (17)
✓ built in 746ms
1 passed (1.9s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
[OK] Entorno listo. Puedes trabajar.
```

## Acceptance

- [x] Extrae nombres limpios desde listas numeradas (1. Juan, 2- Pedro), viñetas, saltos de línea y listas separadas por comas
- [x] Detecta nivel opcional (1..5) cuando viene junto al nombre (ej. 'Juan 4' o 'Juan (4)') y asigna nivel por defecto configurable cuando no viene
- [x] Ignora líneas vacías, encabezados comunes o ruido sin perder nombres válidos y reporta explícitamente si no se encontró ningún participante
- [x] Todos los formatos soportados y casos borde tienen tests unitarios en Vitest
