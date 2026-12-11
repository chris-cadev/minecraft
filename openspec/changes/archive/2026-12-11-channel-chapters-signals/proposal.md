# Proposal: channel-chapters-signals

## Why

`chapters.py` detecta fronteras solo con 3 señales suaves (cambio visual, silencio binario, espaciamiento) y no sabe nada de los cortes reales que `process.py` ya calculó: en zonas planas no hay picos y los capítulos salen ralos o agrupados por la guarda de 30s en vez de por contenido. Además la señal de silencio es binaria (pierde matices entre murmullo y silencio total) y no hay detección de cortes duros, que es justo lo que `scdet` de ffmpeg da gratis en la misma pasada.

## What Changes

- Nuevo flag `--anchors EDL.json` en `chapters.py`: lee los `keeps` del EDL (raw time), los remapea a tiempo de exports (`t_out = t_raw − cortado_antes`) con snap al siguiente keep si caen en un corte, y los impone como fronteras garantizadas (anclas) que la guarda de 30s respeta igual que las demás.
- Nueva 4ta señal difusa `corte_duro` [0,1] desde `scdet` en la misma pasada ffmpeg (umbral ~10–30, a calibrar): picos cercanos a un hard cut suben de score.
- Nueva 5ta señal `energia` continua desde `astats`/RMS en la misma pasada: distingue valle tenue vs silencio muerto vs pico (combate/susto), reemplazando el uso binario donde aporte. Reglas nuevas solo para las combinaciones que importan (~14–16 en total).
- Sin segunda pasada, sin dependencias nuevas (solo ffmpeg + stdlib), sin tocar `process.py`, sin tocar el flujo `.toml`/TUI/VLM.
- Explícitamente fuera: black/freeze frames (info casi duplicada con silencio), transcript/Whisper, vectores de movimiento.

## Capabilities

### New Capabilities

- `channel-chapters`: define completa la capacidad (consolida los deltas sin archivar previos más anclas EDL remapeadas y señales `corte_duro` + `energia`). Al archivar crea `specs/channel-chapters/spec.md`; los changes anteriores quedan como historial sin archivar.

### Modified Capabilities

(none — la capacidad aún no existe en `openspec/specs/`; este change la crea completa)

## Impact

- `channel/scripts/chapters.py`: filtro `scdet` + `astats` en el mismo comando ffmpeg; `fuzzy_score()` gana 2 entradas; `pick_boundaries()` acepta anclas remapeadas; `--anchors`, `--dump-scores` incluye las 5 series.
- `channel/scripts/prefill.py`: pasa `--anchors <video>.edl.json` automáticamente cuando el EDL hermano exista (mismo patrón que `--from-file`).
- Docs: `channel/AGENTS.md` mapa de señales si aplica; sin cambios en `process.py`, TUI, templates ni `.env` (umbrales con defaults, calibración en spike).
