# Proposal

## Why

El RTP actual (`min-radius 200 / max-radius 5000`) deja a los jugadores demasiado cerca del spawn para el survival disperso que se busca. Se quiere una corona `1000-5000​00` y que ese ajuste quede persistido en el repositorio, no solo como edición manual en labserv001 que se pierde u olvida.

## What Changes

- Persistir la configuración RTP deseada en el repo: mundo `world` con `min-radius: 1000` y `max-radius: 500000` (centro `0,0`, `use-world-border: true`, resto de `rtp:` sin cambios salvo decisión explícita).
- Documentar el mecanismo de aplicación al servidor en vivo (`plugins/SimpleTP/config.yml` + `simpletp reload`) sin restart.
- Registrar la verificación de precondición: worldborder `59999968` (radio ~30M), por lo que `max 500000` no es recortado por `border-margin: 16`.
- **BREAKING** (gameplay): los `/rtp` futuros caen lejos (≥1000 bloques, hasta 500k); aumenta generación de chunks y tiempo de búsqueda. Cooldown vigente `300s` (`commands.rtp.cooldown`) se mantiene salvo que el diseño decida cambiarlo.

## Capabilities

### New Capabilities
- `rtp-range`: rango persistido y verificable del teleport aleatorio (min/max por mundo, precondición de borde, aplicación vía reload).

### Modified Capabilities
- Ninguna (los specs base no tienen capacidad RTP; `add-rtp-sign` definió `rtp-sign` como delta de change, no como spec base).

## Impact

- Sistemas: SimpleTP 2.0.0 (`SIMPLETP_VERSION=2.0.0-26.1`), comando `/rtp` y cartel clicable de `add-rtp-sign` (usa `run_command:/rtp`, hereda el rango).
- Archivos repo: nuevo overlay/template o script que fije `rtp.worlds.world.min-radius/max-radius` de forma versionada (detalle en design).
- Servidor: solo `plugins/SimpleTP/config.yml` en labserv001 + `simpletp reload`; sin jars nuevos, sin restart.
- Riesgos: picos de generación de chunks a 500k (cooldown 300s como mitigación), jugadores varados lejos (mitigación: `/spawn`, `/back` existentes).
