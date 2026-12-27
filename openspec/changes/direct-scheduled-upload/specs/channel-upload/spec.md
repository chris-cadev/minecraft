# Spec Delta

## ADDED Requirements

### Requirement: Subida programada directa sin estado local
El sistema SHALL programar un video leyendo `publish_at` y `timezone` del `.meta.toml`, resolviendo la fecha futura en la zona IANA indicada y enviándola a YouTube como `publishAt` con privacidad `private` en la misma subida, sin guardar estado local ni exigir un paso posterior de subida.

#### Scenario: Sidecar con fecha futura
- **WHEN** el sidecar declara `publish_at = "2026-12-27 17:15"` y `timezone = "America/Tijuana"` y esa hora aún no llegó en Tijuana
- **THEN** el video se sube de inmediato con `publishAt` resuelto a `2026-12-27T17:15:00-08:00` y privacidad `private`, YouTube lo hace público solo en esa fecha y el sistema devuelve el identificador del video sin crear registros locales

#### Scenario: Fecha pasada o zona inválida
- **WHEN** `publish_at` ya pasó en la zona del sidecar o `timezone` no es una zona IANA válida
- **THEN** la subida se bloquea con el mensaje en español correspondiente antes de contactar a YouTube y no se crea ningún video

### Requirement: Subida inmediata conservada
El sistema SHALL conservar la subida inmediata por Data API v3 (`upload.py`) para sidecars sin `publish_at`, usando la privacidad declarada en el `.meta.toml` y sin enviar `publishAt`.

#### Scenario: Sidecar sin fecha de publicación
- **WHEN** el operador sube un `.meta.toml` con `publish_at = ""`
- **THEN** `upload.py` sube el video de inmediato con la privacidad del sidecar y sin fecha programada
