# Proposal: add-chapter-llm-traceability

## Why

`chapters.py` ya decide mucho solo: qué picos son fronteras, qué frames ve el VLM, qué prompt se envía, qué responde el modelo y cómo se parsea a títulos. Hoy todo eso es efímero: si un título sale mal no hay forma de saber si falló la señal, el prompt, el modelo o el parseo. Se necesita traza por corrida para auditar cada paso después, sin re-correr nada pesado.

## What Changes

- Nuevo flag `chapters.py --trace DIR`: guarda por corrida un directorio revisable con `run.json` (entradas, parámetros efectivos, tiempos por paso), `scores.json` (serie de scores, reutiliza `--dump-scores`), `frames/` (los N stills enviados al VLM), `vlm-request.json` (prompt + modelo + referencias a frames, sin base64 inline), `vlm-response.txt` (respuesta cruda) y `chapters.txt`/`chapters.json` (salida final).
- `prefill.py --write --chapters` acepta `--trace-dir DIR` y lo reenvía a `chapters.py`.
- Sin `--trace` no cambia nada: cero archivos extra, mismo stdout.
- Nunca se guardan secretos (keys, tokens) en la traza; la URL del endpoint se guarda sin credenciales.

## Capabilities

### New Capabilities

- `channel-chapters`: define completa la capacidad (consolida los deltas sin archivar de `channel-video-chapters` e `improve-channel-chapters-quality` más el requisito nuevo de trazabilidad). Al archivar crea `specs/channel-chapters/spec.md`; los changes previos quedan como historial de implementación.

### Modified Capabilities

(none — la capacidad aún no existe en `openspec/specs/`; este change la crea completa)

## Impact

- `channel/scripts/chapters.py`: flag `--trace`, guardado de artefactos por paso.
- `channel/scripts/prefill.py`: flag `--trace-dir` (reenvío).
- Sin cambios en TUI, templates, ni flujo `.toml` (la traza es opt-in por terminal).
- Traza vive donde el usuario diga (`--trace DIR`); no se commitea (exports/ está gitignored de todos modos).
