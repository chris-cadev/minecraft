# Proposal

## Why

En un raw de 16 min / 3.1 GB los dos pases de detección (`silencedetect` + `freezedetect`) tardan minutos sin mostrar nada; solo el encode final reporta `progreso:`. El usuario no sabe si el análisis avanza o se colgó.

## What Changes

- Los pases de detección de `channel/scripts/process.py` reportan progreso a stderr con el mismo prefijo `progreso:` que ya consume la TUI, con fase distinguible: audio (silencios) y video (congelados).
- El 100% de cada fase es el fin de esa pasada; el encode conserva su escala actual. Sin cambios al EDL, al corte ni a la normalización.
- La TUI `Preparar raw` muestra ese progreso sin cambios de protocolo (ya filtra líneas `progreso:`); solo se aclara el texto de fase en la pantalla de análisis.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `video-pipeline`: el reporte de progreso, hoy solo del encode, cubre también la fase de detección (silencios + congelados). Delta sobre el change base `add-video-pipeline-raw-exports` (aún sin archivar/sync); el archivo es el mismo path `specs/video-pipeline/spec.md` con requisito aditivo.

## Impact

- Afecta: `channel/scripts/process.py` (detección con `Popen` + `-progress pipe:2` reutilizando el lector existente), `channel/tui/src/index.tsx` (texto de fase, sin protocolo nuevo).
- Sin cambios a EDL, naming, `upload.py`/`manage.py`, ni a tasks de mise (mismo `channel:process`).
- Riesgo bajo: la detección ya corre ffmpeg sobre todo el archivo, así que `out_time_ms` da el % real sin costo extra.
