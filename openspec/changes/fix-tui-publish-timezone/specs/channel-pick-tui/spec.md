# Spec Delta

## ADDED Requirements

### Requirement: Validación de fecha en la zona del sidecar
La TUI SHALL interpretar `publish_at` como hora local de `timezone` (con `America/Tijuana` por defecto) al validar la fecha de publicación, tanto al revalidar el `.meta.toml` tras editarlo como al escribir una fecha en el paso de programación, y SHALL usar la misma resolución de zona que el backend de la cola.

#### Scenario: Fecha futura local aunque ya pasó en UTC
- **WHEN** el sidecar declara `publish_at = "2026-12-27 17:15"` y `timezone = "America/Tijuana"` y la hora actual es `2026-12-27 09:42` en Tijuana (`17:42 UTC`)
- **THEN** la puerta de validación acepta la fecha sin mostrar `La fecha ya pasó` y la fecha programada equivale a `2026-12-28T01:15:00-08:00`

#### Scenario: Fecha pasada en la zona local
- **WHEN** el sidecar declara `publish_at = "2026-12-27 09:00"` y `timezone = "America/Tijuana"` y la hora actual es `2026-12-27 09:42` en Tijuana
- **THEN** la TUI bloquea con `La fecha ya pasó: elige una futura` y ofrece reabrir el editor

#### Scenario: Misma resolución en invierno y verano
- **WHEN** se valida `2026-07-15 18:00` con `timezone = "America/Tijuana"`
- **THEN** la validación y la confirmación de programación coinciden con el backend y muestran el offset `-07:00` de esa fecha, no `-08:00`

#### Scenario: Zona horaria inválida
- **WHEN** el sidecar declara una `timezone` que no es una zona IANA válida
- **THEN** la TUI bloquea con un mensaje que nombra la zona inválida y no registra la programación

#### Scenario: Fecha escrita en el paso de programación
- **WHEN** el operador escribe una fecha futura en hora de Tijuana en el paso `¿Cuándo se publica?`
- **THEN** la TUI la acepta con base en `timezone` y la confirmación muestra esa misma hora local con su offset
