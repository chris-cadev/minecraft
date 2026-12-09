# Tasks: channel-video-chapters

## 1. Detección liviana (una pasada + difusa)

- [x] 1.1 `channel/scripts/chapters.py`: ffprobe → D; autobalance N/F; `<30s` → 0 capítulos con aviso
- [x] 1.2 Una pasada ffmpeg (frames chicos a pipe + stats de audio) → señales cambio-visual, bajón-audio, tiempo-desde-corte
- [x] 1.3 Motor difuso stdlib (triangular + centroide, reglas cambio×silencio×espaciado) → N fronteras; guardas crisp 00:00/≥3/≥10s después
- [x] 1.4 Flag `--from-txt` (importa `MM:SS título`, normaliza formato) como camino alterno a detectar

## 2. Titulado e inyección al flujo

- [x] 2.1 Titulado VLM OpenAI-compatible en un lote sobre N frames de frontera (`CHAPTERS_VLM_URL`/`CHAPTERS_VLM_MODEL`); sin backend → títulos `[ESCRIBE AQUÍ ...]`
- [x] 2.2 `prefill.py --write --chapters <origen>`: inyecta capítulos reales al body del `.meta.toml` (reemplaza líneas de ejemplo)
- [x] 2.3 Verificar `--check` atora capítulos sin rellenar y que el `.toml` resultante sube vía `--from-file` (offline)
- [x] 2.4 Paso opcional en TUI `MetaGenForm` para adjuntar capítulos (solo si no complica el flujo actual)
- [x] 2.5 Heurística `CHAPTERS_MIN_GAP` (default 30s): `D < 3×GAP` → 0 capítulos con aviso; `N ≤ D/GAP`; documentar en `.env.example`
