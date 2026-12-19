# Spec Delta

## ADDED Requirements

### Requirement: Vista de cola de programados

La TUI SHALL incluir en Home una entrada `Programar / ver cola` que muestre los videos registrados con fecha de publicación, estado e identificador de YouTube, conservando filtro por substring, atajos numéricos y un solo selector activo por pantalla.

#### Scenario: Abrir la cola desde Home

- **WHEN** el usuario elige `Programar / ver cola` en Home
- **THEN** ve la lista de programados con badge de estado y la fecha local junto al nombre del video

#### Scenario: Cola vacía

- **WHEN** no hay videos programados
- **THEN** la pantalla indica dónde programar uno y ofrece volver, sin mostrar una lista vacía sin explicación

#### Scenario: Filtrar programados

- **WHEN** el usuario pulsa `/` y escribe parte del nombre
- **THEN** la lista muestra solo esos programados y `Esc` limpia el filtro como en las demás listas

### Requirement: Programar un video desde la TUI

La TUI SHALL reutilizar el flujo existente de generación y validación de metadata para programar un video, añadiendo la fecha de publicación con su zona horaria y una confirmación que indique que YouTube publicará solo a esa hora.

#### Scenario: Programar desde exports

- **WHEN** el usuario elige un mp4 de `exports/`, completa su `.meta.toml` en el editor y confirma la fecha
- **THEN** el video queda registrado como pendiente con la fecha y zona indicadas

#### Scenario: Confirmación con hora resuelta

- **WHEN** la TUI muestra la confirmación de un video programado para `2026-12-22 18:00`
- **THEN** ve `22/12 18:00 · America/Tijuana (-08:00)`, que la privacidad será `private` y que YouTube publicará solo en esa fecha

#### Scenario: Fecha inválida bloquea

- **WHEN** el usuario escribe una fecha pasada o con formato inválido
- **THEN** la TUI muestra el motivo y no registra el video

#### Scenario: Sin perder la puerta de metadata

- **WHEN** el `.meta.toml` tiene placeholders sin resolver o excede los límites de YouTube
- **THEN** la TUI bloquea la programación igual que bloquea hoy la subida, ofreciendo reabrir el editor

### Requirement: Subir pendientes y cancelar desde la TUI

La TUI SHALL ofrecer acciones para subir los videos pendientes cuando el operador lo decida y para cancelar una programación, esta última con doble confirmación.

#### Scenario: Subir pendientes ahora

- **WHEN** el usuario elige `Subir pendientes ahora` y hay videos pendientes
- **THEN** la TUI muestra progreso y, al terminar, los estados actualizados con sus identificadores

#### Scenario: Cancelar con doble confirmación

- **WHEN** el usuario elige cancelar un video programado
- **THEN** debe confirmar dos veces antes de que se elimine la programación, igual que al borrar un video remoto

#### Scenario: Ver estado del servicio

- **WHEN** el usuario elige `Ver estado/logs`
- **THEN** ve el resumen de la cola y las últimas líneas de registro sin salir de la TUI
