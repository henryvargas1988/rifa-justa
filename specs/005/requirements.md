# Requisitos — feature 005

Una frase EARS por criterio. Cada frase debe poder convertirse en un test
sin añadir comportamiento que no esté escrito.

## Requisitos

- WHEN el usuario ingresa un nombre válido y un nivel (`1..5`) en el formulario manual y envía THE SYSTEM SHALL agregar el participante a la lista visible y limpiar el campo de nombre.
- WHEN el usuario pega texto en el importador de listas y pulsa importar THE SYSTEM SHALL parsear los nombres con `parseParticipantsText`, mostrar errores explícitos si falla o agregar los participantes a la lista editable si tiene éxito.
- WHEN la lista tiene participantes THE SYSTEM SHALL permitir editar el nombre, cambiar el nivel (`1..5`), eliminar un participante individual o limpiar toda la lista.
- WHILE existan participantes o configuración de equipos THE SYSTEM SHALL guardar automáticamente la lista y la cantidad de equipos en `localStorage` y restaurarlos al recargar la página.
- WHEN el usuario selecciona `K >= 2` equipos y pulsa sortear THE SYSTEM SHALL ejecutar `drawBalancedTeams` y mostrar cada equipo con sus jugadores, nivel total y nivel promedio.
- IF `drawBalancedTeams` devuelve un error (por ejemplo, menos participantes que equipos) THEN THE SYSTEM SHALL mostrar el mensaje de error en pantalla sin ocultar la lista de participantes.
- WHEN ya existe un resultado de sorteo y el usuario pulsa re-sortear THE SYSTEM SHALL generar un nuevo sorteo manteniendo intacta la lista actual de participantes.
- WHEN existe un resultado de sorteo y el usuario pulsa copiar resultado THE SYSTEM SHALL copiar el texto formateado para WhatsApp al portapapeles y mostrar confirmación visual (o error explícito si el portapapeles falla).

## Fuera de esta feature

- Subida de imágenes y OCR local con `Tesseract.js` (feature `006`).
- Configuración de Service Worker offline y manifest PWA (feature `007`).
- Generación de múltiples opciones simultáneas y exportación a imagen PNG/JPG con HTML5 Canvas (feature `008`).
