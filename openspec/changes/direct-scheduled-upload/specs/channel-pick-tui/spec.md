# Spec Delta

## ADDED Requirements

### Requirement: Programar y subir en un paso
La TUI SHALL ofrecer una acción de programación que lea `publish_at` y `timezone` del `.meta.toml`, valide la fecha futura con la misma regla del backend, muestre una confirmación con la hora local, el offset resuelto y la privacidad `private`, y al confirmar suba el video directamente mostrando progreso y el resultado, sin vistas de cola, estado pendiente ni acciones de «Subir pendientes ahora» o «Cancelar programación».

#### Scenario: Programar un video con fecha futura
- **WHEN** el operador elige programar un mp4 cuyo sidecar tiene `publish_at = "2026-12-27 17:15"` y `timezone = "America/Tijuana"`
- **THEN** ve `27/12 17:15 · America/Tijuana (-08:00)` y aviso de privacidad `private`, y al confirmar el video se sube con `publishAt`, con progreso y URL/ID al terminar, sin registrar nada en una cola local

#### Scenario: Fecha vencida bloquea antes de subir
- **WHEN** el sidecar tiene una fecha ya pasada en su zona
- **THEN** la TUI muestra `La fecha ya pasó: elige una futura`, ofrece reabrir el editor y no inicia la subida

### Requirement: Aviso de fecha ignorada en subida inmediata
La TUI SHALL distinguir la subida inmediata de la programada y advertir antes de subir cuando un `.meta.toml` con `publish_at` se envía por la vía inmediata, que ignora la fecha.

#### Scenario: Sidecar con fecha en la vía inmediata
- **WHEN** el operador elige «Subir video de exports/» para un mp4 cuyo sidecar declara `publish_at`
- **THEN** la confirmación advierte que la fecha programada se ignorará y que el video se subirá de inmediato con la privacidad del sidecar, y ofrece volver o programarlo en su lugar

#### Scenario: Sidecar sin fecha en la vía inmediata
- **WHEN** el operador elige «Subir video de exports/» para un mp4 sin `publish_at`
- **THEN** la subida inmediata procede igual que antes, sin avisos de programación
