# rtp-range Specification

## Purpose

Define el rango persistido del teleport aleatorio para que el repo sea fuente de verdad del `min-radius`/`max-radius` efectivo en el servidor.

## Requirements

### Requirement: Rango RTP persistido en repo
El sistema SHALL versionar el rango RTP deseado del mundo `world` como `min-radius: 1000` y `max-radius: 500000` (centro `0,0`) en un archivo del repositorio que el deploy o procedimiento documentado aplica a `plugins/SimpleTP/config.yml`.

#### Scenario: Rango versionado
- **WHEN** se lee la fuente de verdad del repo para `rtp.worlds.world`
- **THEN** `min-radius` es `1000` y `max-radius` es `500000`

#### Scenario: Centro y borde sin cambios
- **WHEN** se aplica el rango versionado
- **THEN** `center-x`/`center-z` siguen en `0` y `use-world-border` sigue en `true`

### Requirement: Precondición de borde verificada
El sistema SHALL exigir que el worldborder vigente permita la corona pedida antes de aplicarla (borde vigente `59999968`, radio útil ~30M menos `border-margin: 16`).

#### Scenario: Borde suficiente
- **WHEN** el worldborder vigente es `59999968`
- **THEN** `max-radius 500000` se considera aplicable sin recorte

#### Scenario: Borde insuficiente bloquea
- **WHEN** el worldborder vigente recortaría `max-radius 500000` (radio útil menor)
- **THEN** el cambio no se aplica y se registra el borde observado

### Requirement: Aplicación sin restart
El sistema SHALL aplicar el rango con `simpletp reload` (sin restart) y SHALL mantener el resto del bloque `rtp:` (cooldown `300s`, `avoid-water: true`, `max-attempts: 12`, nether/end deshabilitados) salvo decisión explícita.

#### Scenario: Reload aplica rango
- **WHEN** se actualiza `plugins/SimpleTP/config.yml` en labserv001 y se ejecuta `simpletp reload`
- **THEN** un `/rtp` posterior usa la corona `1000-500000`

#### Scenario: Resto de rtp intacto
- **WHEN** se verifica `plugins/SimpleTP/config.yml` tras aplicar
- **THEN** cooldown, `avoid-water`, `max-attempts` y mundos habilitados conservan sus valores
