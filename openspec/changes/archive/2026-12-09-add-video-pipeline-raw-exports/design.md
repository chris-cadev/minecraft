# Design

## Context

Ver `proposal.md` para el porqué. Estado actual verificado en repo:
- `channel/videos` es symlink a `/mnt/Persist/0_Projects/3_iTube/otro-server/` con `raw/`, `projects/`, `exports/`. Solo video vive fuera del repo.
- Raw real: `screenrecording-2026-12-04_14-04-49.mp4`, 2560x1440 60fps, H.264 + AAC, 960.5s, 3.1 GB, nombre fuera de `naming.md`.
- `exports/` vacío; `local_list.py` solo lista `exports/*.mp4` con ffprobe; TUI Ink+bun tiene Home (`local`/`remote`/`exit`) y `runPy` con progreso por stderr (patrón ya usado por `upload.py` con `progreso:`).
- ffmpeg n9.0.2 disponible con `silencedetect`, `freezedetect`, `mpdecimate`, `silenceremove`; sin `auto-editor`/`scenedetect` instalados; Python 3.15 stdlib.
- `mise.toml` ya expone `channel:pick`/`channel:upload` vía `pick.sh`; patrón a reutilizar para `channel:process`.

## Goals / Non-Goals

**Goals:**
- Un solo comando reproducible `raw/` → `exports/` YouTube-ready preservando fuente, con dry-run auditable.
- Reutilizar patrones existentes (`runPy` + `progreso:` por stderr, `die()` en python, `pick.sh` + bun) sin nuevas dependencias.

**Non-Goals:**
- No editor NLE, no intro/outro brand, no thumbnails auto, no capítulos, no re-encuadre inteligente, no subida automática tras procesar.
- No cambios a `upload.py`/`manage.py`/`auth.py` ni a specs `whitelist`/`www-*`.

## Decisions

1. **Driver Python stdlib `channel/scripts/process.py` + ffmpeg nativo, cero pip nuevo.**
   - Por qué: evita bootstrap (`auto-editor`, `scenedetect`/OpenCV, `librosa`) y cabe en `channel/` sin commitear binarios. `silencedetect` + `freezedetect` ya cubren las dos señales con umbrales tunables.
   - Alternativas descartadas: `auto-editor` (menos control de unión OR + padding, instala deps), `PySceneDetect` (pesado, orientado a cortes de escena no a congelados de gameplay).
2. **Dos pasadas de detección → unión OR → EDL → corte por segmentos + concat.**
   - Pasada 1: `ffmpeg -af silencedetect=noise=-35dB:d=2` y `-vf freezedetect=noise=0.003:d=2` (defaults; flags `--silence-db`, `--still-d`, `--min-cut` los exponen).
   - Unión OR de intervalos + padding 0.3s en bordes + merge de gaps <0.5s → intervalos a conservar; si no hay cortes, se normaliza directo sin concat.
   - Corte con `-ss`/`-t` por segmentos a tempdir + `concat demuxer` + re-encode único de normalización (evita doble pérdida). EDL JSON + log con params y duraciones.
   - Por qué no `silenceremove`/`mpdecimate` en un solo paso: no dan EDL auditable ni permiten dry-run ni padding simétrico.
3. **Normalización que preserva fuente.**
   - Video: `scale` solo si `--height` (con `-2` para par), si no `scale=iw:ih` implícito; `fps` origen salvo VFR → `fps=60` fallback; `format=yuv420p`, `libx264 preset medium CRF {18 default 16-23}`, `+faststart`.
   - Audio: `aformat`, `loudnorm=I=-16:TP=-1.5:LRA=11` (estéreo YouTube gaming), `aac 48k 192k`.
   - Por qué CRF 18 default: fidelidad visual para 1440p60 con tamaño aceptable en disco externo; tunable sin cambiar spec.
4. **CLI `channel:process` fino + TUI gruesa.**
   - `process.py <raw> --serie --titulo [--crf] [--height] [--dry-run] [--force]`; `mise.toml [tasks."channel:process"]` lo envuelve.
   - TUI: Home + `Preparar raw`; nueva pantalla `RawList` (reusa `local_list.py` con `DIR=raw/` o nuevo `raw_list.py` si el formato diverge) → `ProcessForm` (serie/título/crf/height + confirm) → `run` con `progreso:` → `Msg` con ruta final. Tras éxito, `LocalList` ya lo muestra sin cambios.
   - Por qué no tocar `LocalList`: menor blast radius; el flujo subir sigue igual.
5. **Naming y seguridad.**
   - Salida `YYYY-MM-DD_serie_titulo.mp4` validando serie en `recopilacion|gameplay|tutorial`; fecha = día grabación (default mtime del raw). Nunca escribir en `raw/`; tempdir en mismo filesystem de `exports/` para `rename` atómico; no sobreescribir sin `--force`.

## Risks / Trade-offs

- [Risk] OR agresivo corta pausas tensas o panorámicas lentas → Mitigación: defaults conservadores (2s + padding), `--dry-run` obligatorio en TUI como preview, thresholds por flags.
- [Risk] `freezedetect` sensible a compresión/grama de Minecraft en zonas oscuras → Mitigación: `noise=0.003` tunable + `min-cut` + log de % cortado; si corta >40% avisar en salida.
- [Risk] Re-encode 1440p60 16 min lento en CPU → Mitigación: `preset medium` default (no `slow`), progreso por frame, tempdir en disco externo, documentar tiempo esperado (~1x-2x duración).
- [Risk] VFR del screenrecorder rompe A/V sync tras concat → Mitigación: detectar VFR en probe y forzar `fps` + `aresample` en ese caso.
- [Trade-off] CRF 18 + preservar 1440p = archivos ~2-3 GB y subidas largas → aceptado por requisito de máxima calidad; `--height 1080` y `--crf 20` como escape documentado.

## Migration Plan

- Aditivo: archivos nuevos + una task + una entrada TUI; nada existente se mueve. Rollback = borrar `process.py`, revertir `mise.toml`/`index.tsx`, borrar MP4s generados en `exports/` (los raws quedan).
- Validación: `ffprobe` del MP4 + `mise run channel:process --dry-run` sobre el raw real + una corrida real a `exports/` con nombre de prueba + `git status --porcelain` limpio de video/`.secrets`.

## Open Questions

- Ninguna que cambie spec o tareas. Afinado de `noise`/`d` exactos se deja a la corrida de prueba sobre el raw de 3.1 GB (tarea de calibración con `--dry-run`).
