# channel-chapters Specification

## Purpose

Generar capítulos de YouTube (timestamps + títulos) desde el video elegido con costo mínimo, sin reverlo, listos para inyectar al `.meta.toml` del flujo channel existente.

## Requirements

### Requirement: Capítulos en el timeline del video elegido

El sistema SHALL aceptar un archivo de video y devolver capítulos con timestamps relativos a ese video, sin distinguir ni remapear entre raw y exports.

#### Scenario: Timestamps del video dado

- **WHEN** el usuario corre `chapters VIDEO.mp4`
- **THEN** cada timestamp corresponde a ese archivo, el primero es `00:00`.

#### Scenario: Video corto sin capítulos

- **WHEN** el video dura menos de 3 veces el mínimo (`CHAPTERS_MIN_GAP`, default 90 segundos)
- **THEN** el sistema no genera capítulos e informa que no caben 3 capítulos del mínimo.

### Requirement: Autobalance por duración con guardas YouTube

El sistema SHALL derivar el número de capítulos solo desde la duración, garantizando primero `00:00`, mínimo 3 capítulos y mínimo por capítulo según `CHAPTERS_MIN_GAP` (default 30 segundos; YouTube exige ≥10). Sin flags de ajuste.

#### Scenario: Video de 15 minutos

- **WHEN** el video dura ~900 segundos
- **THEN** el sistema propone ~20 capítulos de ~45 segundos cada uno.

#### Scenario: Video de 60 segundos sin capítulos

- **WHEN** el video dura 60 segundos (menos de 3×30s)
- **THEN** el sistema no genera capítulos e informa que no caben 3 capítulos del mínimo.

### Requirement: Una sola pasada liviana con lógica difusa

El sistema SHALL detectar fronteras de capítulo en una única pasada sobre el video usando señales baratas (cambio visual, bajón de audio, tiempo desde el último corte) fusionadas con lógica difusa, sin guardar frames ni correr múltiples análisis.

#### Scenario: Frontera en cambio con silencio

- **WHEN** hay cambio visual grande junto a bajón de audio
- **THEN** el score de frontera es alto en ese punto.

#### Scenario: Supresión de cortes pegados

- **WHEN** un candidato cae a menos de 10 segundos del corte anterior
- **THEN** el sistema lo suprime aunque la señal sea fuerte.

### Requirement: Fronteras orgánicas sin cuantizar

El sistema SHALL colocar cada frontera en el pico real de la señal a precisión nativa de segundo (p. ej. segundo 31, minuto 1:37), nunca redondeada ni ajustada a la cuadrícula de muestreo ni a números cerrados. Las guardas solo eliminan candidatas, jamás las mueven.

#### Scenario: Pico fuera de número redondo

- **WHEN** el score máximo cae en el segundo 91 con muestreo cada 15 segundos
- **THEN** la frontera queda en 01:31, no en 01:30.

#### Scenario: Guarda que no mueve

- **WHEN** una candidata válida viola el mínimo de 10 segundos
- **THEN** el sistema la descarta en vez de recorrerla al segundo válido más cercano.

### Requirement: Importe de capítulos existentes

El sistema SHALL aceptar `--from-txt ARCHIVO` con capítulos `MM:SS título` (p. ej. salida de yt-chapters) y usarlos en vez de detectarlos.

#### Scenario: Importar resumido de yt-chapters

- **WHEN** el usuario pasa `--from-txt youtube_chapters_resumido.txt`
- **THEN** esos capítulos y títulos se usan tal cual, normalizados a `MM:SS`/`H:MM:SS`.

### Requirement: Titulado asistido sin rewatch

El sistema SHALL proponer un título por capítulo (VLM OpenAI-compatible sobre los frames de frontera, endpoint por variable de entorno) y dejar marcador `[ESCRIBE AQUÍ ...]` cuando no haya backend disponible o el título venga vacío.

#### Scenario: Sin backend VLM

- **WHEN** no hay endpoint VLM alcanzable
- **THEN** cada capítulo sale con timestamp real y título `[ESCRIBE AQUÍ ...]`, y `prefill --check` lo atora igual que otros marcadores.

### Requirement: Inyección al sidecar existente

El sistema SHALL inyectar los capítulos al body del `.meta.toml` vía `prefill.py --write`, reemplazando las líneas de ejemplo sin alterar el resto del flujo (nvim, `--check`, `--from-file`).

#### Scenario: Generar sidecar con capítulos reales

- **WHEN** el usuario genera el `.meta.toml` con capítulos detectados o importados
- **THEN** el body trae gancho + resumen + capítulos reales + CTA + ficha, sin líneas `00:00` de ejemplo.
