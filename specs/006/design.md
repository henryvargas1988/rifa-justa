# Diseño — feature 006

## Decisiones

- **Motor OCR:** `tesseract.js` ejecutándose 100% en el navegador mediante su Web Worker integrado, con idioma `'spa'` (español) y callback de progreso (`0..100`).
  - *Alternativa descartada:* enviar la imagen a un backend o LLM de visión, porque viola el principio de cero servidor y cero dependencia de IA en la nube.
- **Servicio desacoplado (`app/src/services/ocr.ts`):** Expone `extractTextFromImage(file, onProgress, engine?)` para validar tipo de archivo (`image/*`), reportar progreso y facilitar pruebas unitarias/E2E con un motor mockeable sin depender de red en tests automatizados, además de probar el flujo real en navegador.
- **Revisión editable antes de importar:** Tras reconocer el texto, si `parseParticipantsText` detecta nombres, se muestran en una vista previa editable (texto limpio ya formateado uno por línea, o filas editables) para que el usuario corrija errores típicos del OCR antes de pulsar "Confirmar e importar".

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/package.json` | modificar: añadir dependencia `tesseract.js` |
| `app/src/services/ocr.ts` | crear: servicio de OCR local con validación de imagen y progreso |
| `app/src/services/ocr.test.ts` | crear: pruebas unitarias en Vitest (validación de archivo, progreso, texto vacío, fallo) |
| `app/src/components/ParticipantInput.tsx` | modificar: añadir pestaña "Desde foto", barra/texto de progreso y vista previa editable |
| `app/src/App.test.tsx` | modificar: test de integración del flujo "Desde foto" |
| `app/e2e/app_base.spec.ts` | modificar: añadir prueba E2E de carga de imagen de prueba con texto |

## Contratos

- `extractTextFromImage(file: File, onProgress?: (progress: OcrProgress) => void): Promise<OcrOutcome>`
- `OcrOutcome = { ok: true; text: string } | { ok: false; error: string }`
