# Diseño — feature 004

## Decisiones

- **Parser determinístico por pipeline de líneas/tokens:**
  1. Validar `defaultLevel` (`1..5`, por defecto `3`).
  2. Dividir por saltos de línea (`\r?\n`).
  3. Para cada línea, si termina en `:` sin contenido posterior útil (encabezado común como `Confirmados:` o `Lista miércoles:`), descartarla.
  4. Si la línea contiene comas o punto y coma, dividirla en sub-elementos.
  5. Por cada elemento: limpiar prefijos de lista (numeración `1.`, `1)`, `1-`, `1:`, viñetas `-`, `*`, `•` y emojis iniciales), extraer sufijo opcional de nivel `1..5` (`(N)`, `[N]`, `- N`, `: N`, o espacio + `N` al final), limpiar espacios múltiples y descartar si quedó vacío o sin letras/dígitos.
  - *Alternativa descartada:* un único regex monolítico, porque se vuelve frágil al combinar listas de WhatsApp con comas y niveles opcionales.
- **Resultado discriminado:** `{ ok: true, players: ParsedPlayer[] } | { ok: false, error: string }`, consistente con `teamBalancer.ts`.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/src/domain/textListParser.ts` | crear: `parseParticipantsText` y tipos `ParsedPlayer`, `ParseOptions`, `ParseOutcome` |
| `app/src/domain/textListParser.test.ts` | crear: suite de pruebas unitarias en Vitest para todos los formatos y casos borde |

## Contratos

- Entrada: `parseParticipantsText(input: string, options?: { defaultLevel?: number })`
- Salida exitosa (`ok: true`): `{ ok: true, players: Array<{ name: string; level: number }> }`
- Salida de error (`ok: false`): `{ ok: false, error: string }` en español neutro.
