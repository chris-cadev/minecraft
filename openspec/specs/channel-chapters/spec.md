# channel-chapters Specification

## Purpose

Generar capítulos de YouTube (timestamps + títulos) desde el video elegido con costo mínimo, sin reverlo, listos para inyectar al `.meta.toml` del flujo channel existente.

## Requirements

### Requirement: Importe de capítulos existentes

El sistema SHALL aceptar capítulos importados (`--from-txt` con `MM:SS título` y `--chapters` con export Resolve `.edl`/`.csv` vía conversor a `HH:MM:SS Título`) y usarlos en vez de detectarlos; cuando hay `.csv` de Resolve disponible, ese manda (fuente prioritaria). Cada lista importada SHALL cumplir las heurísticas heredadas: mínimo 3 capítulos, mínimo 10s por capítulo (aviso a stderr sin bloquear), truncado a segundo, offset auto-detectado, `00:00:00` = título del video y orden ascendente.

#### Scenario: Importar resumido de yt-chapters

- **WHEN** el usuario pasa `--from-txt youtube_chapters_resumido.txt`
- **THEN** esos capítulos y títulos se usan tal cual, normalizados a `MM:SS`/`H:MM:SS`.

#### Scenario: CSV de Resolve es la fuente prioritaria

- **WHEN** hay export de Resolve (`.csv`/`.edl`) disponible para el video
- **THEN** se usa esa lista convertida (`00:00:00` = título, hora 2 dígitos, offset auto) en vez de cualquier otra fuente.

#### Scenario: Rama video ya no detecta

- **WHEN** `prefill.py` recibe `--chapters VIDEO.mp4` (rama autodetección)
- **THEN** no corre detección ni VLM y devuelve error accionable que dirige al `.csv` de Resolve.

### Requirement: Inyección al sidecar existente

El sistema SHALL inyectar los capítulos al body del `.meta.toml` vía `prefill.py --write`, reemplazando las líneas de ejemplo sin alterar el resto del flujo (nvim, `--check`, `--from-file`).

#### Scenario: Generar sidecar con capítulos reales

- **WHEN** el usuario genera el `.meta.toml` con capítulos importados (Resolve o `.txt`)
- **THEN** el body trae gancho + resumen + capítulos reales + CTA + ficha, sin líneas `00:00` de ejemplo.
