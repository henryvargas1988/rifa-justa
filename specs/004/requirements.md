# Requisitos — feature 004

Una frase EARS por criterio. Cada frase debe poder convertirse en un test
sin añadir comportamiento que no esté escrito.

## Requisitos

- WHEN el texto contiene participantes separados por saltos de línea, comas o punto y coma THE SYSTEM SHALL extraer cada nombre limpio sin espacios sobrantes.
- WHEN una entrada incluye numeración inicial (`1. Nombre`, `2) Nombre`, `3 - Nombre`) o viñetas/emojis iniciales (`- Nombre`, `* Nombre`, `• Nombre`, `✅ Nombre`) THE SYSTEM SHALL eliminar el prefijo y conservar únicamente el nombre limpio.
- WHEN un participante incluye un nivel opcional del `1` al `5` al final (`Nombre 4`, `Nombre (4)`, `Nombre [4]`, `Nombre - 4`, `Nombre: 4`) THE SYSTEM SHALL extraer ese nivel entero y removerlo del nombre.
- WHEN un participante no incluye nivel explícito THE SYSTEM SHALL asignarle el nivel por defecto configurable (`defaultLevel`, `3` si no se especifica).
- WHEN el texto incluye líneas vacías, solo puntuación/emojis o encabezados comunes terminados en `:` (ej. `Confirmados:`, `Lista:`) THE SYSTEM SHALL ignorarlos sin perder los participantes válidos.
- IF `defaultLevel` no es un entero entre `1` y `5` THEN THE SYSTEM SHALL devolver un error explícito sin parsear.
- IF el texto está vacío o tras limpiar no se encuentra ningún participante válido THEN THE SYSTEM SHALL devolver un error explícito indicando que no se encontraron participantes.

## Fuera de esta feature

- Llamadas a APIs de IA, OCR de imágenes (feature `006`) o interfaz de pegado/revisión (feature `005`).
- Deduplicación automática agresiva (dos personas con el mismo primer nombre, ej. dos "Carlos", deben conservarse salvo que el usuario los edite en UI).
