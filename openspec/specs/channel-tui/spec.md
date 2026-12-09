# channel-tui Specification

## Purpose

La TUI del canal necesita entrada de texto que se pueda corregir y descripciones multilínea, para que subir y editar videos no obligue a reescribir el texto.

## Requirements

### Requirement: Edición con cursor en campos de texto

Todo `TextInput` SHALL permitir mover el cursor con flechas izquierda/derecha (+ Home/End al inicio/fin), insertar y borrar en la posición del cursor, y borrar la palabra anterior con Alt+Backspace. Enter envía, Esc vuelve atrás.

#### Scenario: Corregir sin reescribir
- **WHEN** el usuario escribe `caida del puento`, mueve el cursor con flechas y corrige
- **THEN** el valor enviado es `caida del puente` sin haber reescrito todo

#### Scenario: Borrado por palabra
- **WHEN** el campo contiene `tour base inicial` con el cursor al final y se pulsa Alt+Backspace
- **THEN** el campo queda en `tour base ` (se borra `inicial`)

### Requirement: Descripción multilínea al subir y editar

Los campos de descripción SHALL aceptar saltos de línea (Enter inserta `\n`) y enviarse con una combinación explícita (default: Alt+Enter, verificada contra terminales reales en la implementación). El texto se muestra con sus saltos y no se trunca.

#### Scenario: Descripción de tres líneas al subir
- **WHEN** en `UploadForm` se escriben tres líneas y se envía con Alt+Enter
- **THEN** `upload.py` recibe las tres líneas y el video queda con esa descripción en YouTube

#### Scenario: Editar descripción existente
- **WHEN** en `MetaAction` se abre una descripción multilínea existente
- **THEN** se muestra completa con saltos y se puede editar y guardar conservándolos

### Requirement: Compatibilidad del backend

El backend SHALL aceptar descripciones con `\n` sin cambios: `upload.py` y `manage.py metadata` ya reciben el string por array de args y lo envían tal cual a la API.

#### Scenario: Sin regresión en subida
- **WHEN** se sube con descripción de una sola línea como antes
- **THEN** el comportamiento es idéntico al actual
