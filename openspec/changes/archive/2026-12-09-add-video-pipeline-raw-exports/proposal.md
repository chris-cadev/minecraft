# Proposal

## Why

Hay un raw de 16 min en `channel/videos/raw/` (2560x1440 60fps, 3.1 GB, nombre fuera de `naming.md`) sin paso definido a `exports/`. Hoy `mise run channel:pick` solo sabe subir desde `exports/`, así que el corte entre grabar y publicar es manual y sin estándar de calidad YouTube.

## What Changes

- Nuevo pipeline `raw/` → `exports/` con ffmpeg + driver Python stdlib (sin nuevas dependencias): detecta silencios y cuadros congelados, corta con lógica OR agresiva, normaliza A/V YouTube-ready y escribe a `exports/` con nombre `YYYY-MM-DD_serie_titulo.mp4`.
- Preserva máxima calidad del fuente por defecto: mantiene resolución y fps origen (1440p60 en el caso actual), `yuv420p`, H.264 CRF 18 (tunable), AAC 48 kHz, `loudnorm`, `+faststart`. Flag opcional `--height` para forzar bajada a 1080p/720p cuando se quiera archivo ligero.
- Nuevo `mise run channel:process <raw> [--dry-run] [--crf N] [--height H] [--force]` para CLI, con modo `--dry-run` que reporta cortes sin escribir.
- Nueva entrada en la TUI (`Preparar raw -> exports/`): lista `raw/`, elige archivo, corre el pipeline con progreso y deja el resultado visible en el flujo existente de subida.
- `raw/` nunca se modifica; cada corrida genera EDL/log de cortes para auditoría.

## Capabilities

### New Capabilities

- `video-pipeline`: normalización YouTube-ready con preservación de fuente, detección y corte de tramos muertos (silencio O quietud), salida a `exports/` según `naming.md`, entradas CLI (`channel:process`) y TUI (`Preparar raw`), modo dry-run y re-ejecución segura.

### Modified Capabilities

- Ninguna. `channel:pick` / subida existente no cambia requisitos, solo recibe archivos ya procesados.

## Impact

- Afecta: `channel/scripts/process.py` (nuevo), `channel/scripts/local_list.py` (extender o nuevo listado raw), `channel/tui/src/index.tsx` (nueva pantalla), `mise.toml` (task `channel:process`), docs `channel/videos/README.md` + `channel/checklists/naming.md` (aclarar renombre).
- Sin cambios a `server/`, `www/`, ni a `upload.py`/`manage.py`/`auth.py`.
- Requiere ffmpeg/ffprobe ya instalados (n9.0.2 verificado). Sin pip nuevo. Solo opera sobre disco externo `/mnt/Persist` vía symlink `channel/videos`.
