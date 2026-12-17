# Implementación — feature 010

**Carril:** fast
**Estado al terminar este informe:** in_progress

## Archivos

- `app/src/domain/rosterMatcher.ts`, `app/src/domain/rosterMatcher.test.ts` — normalización sin tildes/mayúsculas, coincidencia exacta, por primer nombre sin ambigüedad, tolerancia conservadora de OCR (distancia <= 1 en >= 6 letras) y `applyRosterLevels`.
- `app/src/domain/textListParser.ts` — añadido `parseParticipantsDetailed` para distinguir niveles explícitos de niveles por defecto.
- `app/src/services/storage.ts`, `app/src/services/storage.test.ts` — persistencia independiente del catálogo reutilizable (`loadRoster`, `saveRoster`, `upsertRosterEntries`).
- `app/src/components/ParticipantInput.tsx`, `app/src/components/ParticipantList.tsx`, `app/src/App.tsx`, `app/src/App.css` — autocompletado automático de niveles desde catálogo en entrada manual, pegado de texto y OCR; sección colapsable "Jugadores guardados" para reutilizar o borrar del catálogo.
- `app/src/App.test.tsx`, `feature_list.json` — prueba de integración del ciclo completo de catálogo reutilizable y registro de `010`.

## Verificación

Comando:

```text
./init.sh
```

Resultado:

```text
Test Files  8 passed (8) / Tests  46 passed (46)
✓ built in 931ms
4 passed (3.0s) [Playwright mobile-chromium]
[OK] Suite de aplicación en verde (./scripts/verify.sh)
```

## Acceptance

- [x] storage.ts persiste el catálogo de jugadores conocidos de forma independiente a la lista activa (sobrevive a Limpiar lista)
- [x] rosterMatcher.ts detecta coincidencias exactas sin tildes/mayúsculas, por primer nombre sin ambigüedad y tolerancia conservadora de OCR
- [x] Al importar por texto o foto sin nivel explícito, se asigna automáticamente el nivel del catálogo si hay coincidencia
- [x] La UI permite ver/reutilizar/eliminar jugadores del catálogo guardado y ./init.sh termina en verde
