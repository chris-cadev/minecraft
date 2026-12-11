# channel-resolve-markers Specification

## Purpose

Convertir los exports de markers de DaVinci Resolve a capítulos YouTube listos para inyectar al `.meta.toml`, sin depender de detección automática.

## Requirements

### Requirement: Conversión de exports Resolve a capítulos

El sistema SHALL convertir Timeline Markers to EDL y Edit Index `.csv` a lista `HH:MM:SS Título` con hora siempre de 2 dígitos, ordenada y sin depender del fps exacto.

#### Scenario: CSV real genera capítulos esperados

- **WHEN** se convierte el Edit Index real con título `[GAMEPLAY] Contruyendo Casa, Cimientos 20261211 Otro Server`
- **THEN** las primeras líneas son `00:00:00 [GAMEPLAY] Contruyendo Casa, Cimientos 20261211 Otro Server`, `00:01:09 Susto del mercader`, `00:01:22 Continuar ordenando` y `00:01:38 Recojer cultivo`.

#### Scenario: EDL ambos sabores

- **WHEN** el `.edl` usa líneas `|C:|M:|D:` modernas o nota libre vieja (línea siguiente al evento)
- **THEN** ambas se parsean al mismo formato `HH:MM:SS Título`.

#### Scenario: CSV usa Notes cuando Name vacía

- **WHEN** el Edit Index trae `Name` vacía y título en `Notes` (columnas `Source In` + `Notes`)
- **THEN** el título sale de `Notes` y la primera columna con contenido manda por fila.

### Requirement: Offset de timeline y precisión a segundo

El sistema SHALL restar el offset de inicio de timeline auto-detectado (01h si todo ≥1h, si no 00:00) y truncar frames a segundo, sin redondear por rejilla.

#### Scenario: Timeline desde 00:00

- **WHEN** el export arranca en `00:00:00:00` con markers en `00:01:09:56` y `00:01:22:49`
- **THEN** salen `00:01:09` y `00:01:22` (frames truncados, no redondeados).

#### Scenario: Timeline desde 01:00

- **WHEN** todos los markers son ≥1h (timeline típico `01:00:00:00`)
- **THEN** se resta 1h y el primer capítulo queda en `00:00:00`.

### Requirement: Capítulo inicial y avisos de validez YouTube

El sistema SHALL fijar `00:00:00` al título del video (`--title` o stem del archivo) y avisar a stderr si hay menos de 3 capítulos o alguno dura menos de 10s, sin fallar.

#### Scenario: 00:00:00 es el título

- **WHEN** el primer marker no está en cero o trae otro texto
- **THEN** se inserta o reemplaza `00:00:00` con el título del video.

#### Scenario: Avisos sin bloquear

- **WHEN** resultan 2 capítulos o un salto `<10s`
- **THEN** se emite `aviso:` a stderr y la lista igual se genera en orden ascendente.
