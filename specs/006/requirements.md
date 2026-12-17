# Requisitos — feature 006

Una frase EARS por criterio. Cada frase debe poder convertirse en un test
sin añadir comportamiento que no esté escrito.

## Requisitos

- WHEN el usuario abre la pestaña "Desde foto" THE SYSTEM SHALL mostrar un selector de imagen (`accept="image/*"`) compatible con cámara y galería en móvil.
- IF el usuario selecciona un archivo que no es una imagen válida THEN THE SYSTEM SHALL mostrar un error explícito sin ejecutar el OCR ni bloquear la aplicación.
- WHEN el usuario selecciona una imagen válida THE SYSTEM SHALL ejecutar reconocimiento de texto local (`Tesseract.js` en español) mostrando el estado y porcentaje de progreso real en pantalla.
- WHEN el OCR termina con texto legible THE SYSTEM SHALL pre-procesar el texto con `parseParticipantsText` y presentar una vista previa editable para corregir nombres antes de confirmarlos en la lista de participantes.
- IF el OCR no reconoce texto útil o falla al procesar la imagen THEN THE SYSTEM SHALL mostrar un mensaje de error explícito permitiendo intentar con otra imagen o usar entrada manual.

## Fuera de esta feature

- Llamadas a APIs externas de visión o IA en la nube.
- Empaquetado offline de los archivos `.traineddata` dentro del Service Worker (se cubre en `007`).
