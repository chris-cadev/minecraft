# Proposal

## Why

Subir un video con descripción útil hoy es impráctico: el campo es de una sola línea (Enter = enviar) y el `TextInput` no permite mover el cursor, por lo que corregir el texto es reescribirlo. Las descripciones de YouTube reales son multilínea.

## What Changes

- `TextInput` gana edición real: cursor con flechas + Home/End, borrado por palabra (Alt+Backspace), manteniendo Enter=enviar, Esc=volver, Backspace=borrar.
- Nuevo modo multilínea: Enter inserta salto de línea, Alt+Enter envía (se verifica la secuencia real que manda la terminal en la implementación; fallback: otra combinación distinguible).
- Descripción multilínea en `Subir video` y en `Editar título/descripción/tags` (mismo componente), sin truncar a 200 caracteres y mostrando el texto con sus saltos.
- Backend sin cambios: `upload.py`/`manage.py` ya pasan el string tal cual (args array, sin shell); YouTube acepta `\n`.

## Capabilities

### New Capabilities

- `channel-tui`: comportamiento de entrada de texto de la TUI (edición con cursor, borrado por palabra, modo multilínea con envío explícito) y formularios que lo usan (subida y edición de metadata).

### Modified Capabilities

- Ninguna (no hay spec principal previa de la TUI; los changes base siguen sin archivar).

## Impact

- Afecta: `channel/tui/src/components.tsx` (`TextInput` + variantes), `channel/tui/src/index.tsx` (campos de descripción en `UploadForm` y `MetaAction`).
- Sin cambios a `channel/scripts/*.py`, `mise.toml`, ni specs `video-pipeline`.
- Riesgo: la secuencia exacta de Alt+Enter / Alt+Backspace depende de la terminal; se verifica con test pty en la implementación y se deja fallback documentado.
