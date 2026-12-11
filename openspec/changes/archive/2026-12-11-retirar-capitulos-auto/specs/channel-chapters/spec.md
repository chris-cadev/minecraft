# Spec Delta

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Capítulos en el timeline del video elegido

**Reason**: La autodetección desde video se pausa por costosa e imprecisa; el flujo pasa a importación editorial (CSV Resolve primero). Lo aprendido queda en `docs/spikes/capitulos-auto-2026-12.md` para retomarlo con mejor tecnología.
**Migration**: Usar el export de Resolve (Edit Index `.csv` o Markers `.edl`) como `--chapters`; ver el spike para el diseño de detección archivado.

### Requirement: Autobalance por duración con guardas YouTube

**Reason**: Derivar N capítulos desde la duración solo tenía sentido con detección automática; con importación editorial el N lo decide el editor. Las guardas útiles (`≥3`, `≥10s`) se conservan normadas en Importe de capítulos existentes.
**Migration**: Marcar capítulos en Resolve y validar con las heurísticas heredadas del importador.

### Requirement: Una sola pasada liviana con lógica difusa

**Reason**: Spike pausado (señales baratas + puntaje suave) por precisión insuficiente y costo de ffmpeg/VLM en el flujo; documentado para rehacerlo.
**Migration**: Importar desde Resolve; ver `docs/spikes/capitulos-auto-2026-12.md` (How-to para rehacerlo).

### Requirement: Anclas EDL remapeadas

**Reason**: Las anclas `EDL.json` (raw→exports) solo alimentaban la detección automática; sin auto no hay qué anclar.
**Migration**: Sin reemplazo en el flujo; el `EDL.json` de `process.py` sigue existiendo para auditoría de cortes.

### Requirement: Fronteras donde cambia lo que pasa

**Reason**: Criterio narrativo de la detección automática pausada; con importación la frontera la decide el editor en Resolve.
**Migration**: Colocar cada marker donde empieza la actividad nueva y exportar a `.csv`/`.edl`.

### Requirement: Títulos narrativos, descriptivos y buscables

**Reason**: Titulado VLM pausado (sin backend fiable y calidad insuficiente); los títulos ahora vienen del editor en `Notes`.
**Migration**: Titular en la columna `Notes` del Edit Index; la traza VLM deja de generarse en este flujo.

### Requirement: Voz en primera persona del presente

**Reason**: Guideline del titulador VLM pausado junto con el titulador.
**Migration**: Mantener el registro a mano en `Notes` si se quiere coherencia con capítulos anteriores.

### Requirement: Idioma configurable de títulos y descripciones

**Reason**: `CHAPTERS_LANG` solo gobernaba el titulador VLM pausado; la metadata de templates sigue en español fijo.
**Migration**: Escribir `Notes` en español Tijuana casual; si se retoma el titulador, el spike documenta el perfil `es`.
