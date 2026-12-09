# Proposal: channel-video-chapters

## Why

Los capítulos estilo `Capturando Vacas` (gancho + timestamps + resumen) elevan la calidad de cada video, pero hoy escribirlos exige rever el video completo. El pipeline de lab (`yt-chapters` + LM Studio) sí los genera, mas cuesta 7GB de venv, GPU dedicada y decenas de minutos por video. Se necesita lo mismo a una fracción del costo: timestamps + títulos propuestos sin rewatch.

## What Changes

- Nuevo script `channel/scripts/chapters.py`: recibe UN video (el que se elija, sin distinguir raw/exports) y devuelve capítulos en el timeline de ese video.
- Una sola pasada ffmpeg con señales baratas (cambio visual + bajón de audio + tiempo desde el último corte); sin múltiples pasadas ni frames guardados.
- Motor difuso en stdlib que fusiona las señales en score de frontera; autobalance por duración (N de capítulos derivado, sin perillas) con guardas crisp de YouTube (00:00 primero, ≥3 capítulos, ≥10s c/u, <30s sin capítulos).
- Flag `--from-txt` para importar capítulos existentes (p. ej. `youtube_chapters_resumido.txt` de yt-chapters) en vez de detectarlos.
- Titulado VLM OpenAI-compatible solo sobre los N frames de frontera (endpoint por env var: LM Studio local o API hospedada); si no hay backend, deja títulos `[ESCRIBE AQUÍ ...]`.
- `prefill.py --write` inyecta los capítulos al body del `.meta.toml`; el flujo existente (nvim, `--check`, subir) no cambia.

## Capabilities

### New Capabilities

- `channel-chapters`: genera capítulos (timestamps + títulos) desde un video en una sola pasada liviana con lógica difusa, o importándolos de un txt, listos para el `.meta.toml`.

### Modified Capabilities

(none — `channel-metadata` vive solo como delta sin archivar de `channel-sidecar-metadata`; este change no altera sus requirements)

## Impact

- Nuevo: `channel/scripts/chapters.py` (+ motor difuso en el mismo archivo o `fuzzy.py`, stdlib).
- Modificado: `channel/scripts/prefill.py` (nuevo flag `--chapters` / lectura de capítulos), `channel/tui/src/index.tsx` (paso opcional de capítulos en `MetaGenForm` solo si no rompe el flujo actual).
- Fuera de alcance: GPU/venv/LM Studio dentro del repo, remapeos raw↔exports, TUI dedicada de capítulos, edición de video.
- `yt-chapters` y LM Studio siguen fuera del repo como fuente opcional de txt.
