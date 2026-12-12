# Spec Delta

## MODIFIED Requirements

### Requirement: Validación de límites YouTube

La puerta pre-subida SHALL validar el contenido del `.meta.toml` contra los límites (título 100, descripción 5000, tags 500 en conjunto), mostrando contador `n/límite` en el resumen y bloqueando la subida con mensaje accionable al exceder. Los formularios que queden en la TUI (paths, títulos cortos de una línea) mantienen sus propios contadores donde apliquen.

#### Scenario: Título excedido bloquea

- **WHEN** el toml trae un título de 120 caracteres al salir de nvim
- **THEN** el operador ve `Título 120/100: recorta 20 caracteres` y no avanza a confirmar

#### Scenario: Tags excedidos avisan

- **WHEN** los tags del toml suman más de 500 caracteres
- **THEN** el resumen muestra el exceso y sugiere quitar tags antes de subir

### Requirement: Confirmaciones seguras

Las acciones destructivas SHALL mantener doble confirmación y las subidas un resumen recortado (título, privacidad, tamaño, path del toml usado como fuente).

#### Scenario: Borrar pide ID

- **WHEN** el usuario elige borrar un video remoto
- **THEN** debe escribir el video ID exacto en el segundo paso o la acción se cancela sin borrar nada.

#### Scenario: Resumen de subida cita el toml

- **WHEN** el usuario llega al confirm de subida
- **THEN** ve el path del `.meta.toml` usado como fuente (ya no "toml/form").
