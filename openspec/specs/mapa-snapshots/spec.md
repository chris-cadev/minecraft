# mapa-snapshots Specification

## Purpose

Conservar un archivo diario de imágenes del mundo (vista cenital y vista en perspectiva) por cada home de jugador, para documentar el progreso del survival.

## Requirements

### Requirement: Doble toma por cada home
The system SHALL capture, after each daily render, two PNGs per SimpleTP home of every player: one top-down (`-cenital`) and one perspective view (`-vista`).

#### Scenario: Jugador con homes genera pares
- **WHEN** el snapshot diario corre tras un render completo y un jugador tiene N homes
- **THEN** existen N pares `<jugador>-<home>-cenital.png` y `<jugador>-<home>-vista.png` fechados ese día con encuadre fijo (misma distancia/rotación para cenital; distancia fija detrás + pitch del home para vista).

### Requirement: Fallback a última posición sin homes
The system SHALL capture the same pair for players with zero homes, centered on their last known position from `world/playerdata`.

#### Scenario: Jugador nuevo sin homes
- **WHEN** el snapshot corre y un jugador no tiene homes pero sí `playerdata`
- **THEN** existen `<jugador>-cenital.png` y `<jugador>-vista.png` de ese día centrados en su última posición del overworld.

#### Scenario: Posición fuera del overworld se omite
- **WHEN** la última posición o el home está en Nether/End
- **THEN** esa captura se omite en v1 y queda registrada como omitida en el log del run.

### Requirement: Archivo fechado por día
The system SHALL store captures under `/archivo/<YYYY-MM-DD>/` with stable filenames so a future timelapse can filter by suffix.

#### Scenario: Archivo consultable por fecha
- **WHEN** termina el run diario del día D
- **THEN** `/archivo/D/` contiene todos los PNG del día con nombres `<jugador>[-<home>]-{cenital,vista}.png` y el run anterior queda intacto.
