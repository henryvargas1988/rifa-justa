# Diseño — feature 005

## Decisiones

- **Arquitectura en capas limpia:**
  - `app/src/services/storage.ts` encapsula lectura/escritura segura en `localStorage` (con manejo de JSON corrupto sin romper la app).
  - `app/src/domain/formatTeamsText.ts` formatea el resultado del sorteo como texto plano legible para WhatsApp.
  - `app/src/components/` separa la UI en componentes enfocados (`ParticipantInput.tsx`, `ParticipantList.tsx`, `TeamsResult.tsx`) orquestados por `App.tsx`.
  - *Alternativa descartada:* meter toda la lógica de estado, persistencia y formateo en un solo `App.tsx` monolítico.
- **Diseño mobile-first en español neutro:** Controles táctiles cómodos (`min-height: 44px`), contraste alto en tarjetas de equipos (`Equipo 1` oscuro / `Equipo 2` claro para 2 equipos, y acentos diferenciados para 3+), evitando saturación visual.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/src/services/storage.ts` | crear: persistencia en `localStorage` de participantes y `teamCount` |
| `app/src/domain/formatTeamsText.ts` | crear: formateador de equipos a texto plano para compartir |
| `app/src/components/ParticipantInput.tsx` | crear: entrada manual + importador por pegado de texto |
| `app/src/components/ParticipantList.tsx` | crear: lista editable (nombre, nivel 1–5, eliminar, limpiar) |
| `app/src/components/TeamsResult.tsx` | crear: vista de equipos sorteados, métricas y botón copiar |
| `app/src/App.tsx` | modificar: integrar flujo completo, errores explícitos y re-sorteo |
| `app/src/App.css` | modificar: estilos mobile-first y tarjetas de equipos |
| `app/src/App.test.tsx` | modificar: tests de integración con React Testing Library |
| `app/e2e/app_base.spec.ts` | modificar o ampliar: recorrido E2E completo en Playwright (pegar lista, editar, sortear, re-sortear, copiar, recargar persistencia) |

## Contratos

- Cada participante en estado de UI tiene `{ id: string; name: string; level: number }`.
- Todos los errores de validación, parseo o portapapeles se muestran en un contenedor accesible (`role="alert"`).
