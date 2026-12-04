# Tasks

## 1. Pipeline core CLI

- [x] 1.1 Crear `channel/scripts/process.py` (argparse: raw, --serie, --titulo, --crf 16-23 default 18, --height, --silence-db default -35, --still-d default 2, --min-cut default 2, --padding default 0.3, --dry-run, --force) y verificar `python3 channel/scripts/process.py --help` imprime uso
- [x] 1.2 Implementar probe ffprobe (resolución, fps incl. VFR, duración, audio) con error accionable si falta ffmpeg o raw o disco no montado, y verificar corriendo probe contra `channel/videos/raw/screenrecording-2026-12-04_14-04-49.mp4` que reporta 2560x1440 ~60fps
- [x] 1.3 Implementar detección `silencedetect` + `freezedetect`, unión OR, padding 0.3s y merge de gaps <0.5s a EDL, y verificar `--dry-run` sobre el raw real lista intervalos y % ahorrado sin crear nada en `exports/`
- [x] 1.4 Implementar corte por segmentos + concat + re-encode preservando fuente (yuv420p, x264 CRF, AAC 48k, loudnorm, faststart; `scale` solo con `--height`) con tempdir + rename atómico y no-sobreescritura sin `--force`, y verificar salida ffprobe-válida y raw intacto (hash igual)
- [x] 1.5 Calibrar defaults sobre el raw real (`--dry-run` con 2-3 combinaciones de thresholds) y verificar % cortado <40% y ningún tramo vivo <2s cortado según log, dejando nota de params elegidos

## 2. Mise + docs

- [x] 2.1 Agregar `[tasks."channel:process"]` en `mise.toml` que envuelve `process.py` y verificar `mise run channel:process -- --help` y un `--dry-run` real funcionan como documentado
- [x] 2.2 Actualizar `channel/videos/README.md` y `channel/checklists/naming.md` (renombre auto, flags `--height/--crf/--dry-run/--force`, raw inmutable) y verificar comandos copiados del doc corren tal cual

## 3. Integración TUI

- [x] 3.1 Extender listado raw (reusar `local_list.py` con DIR o nuevo `raw_list.py`) con metadata tamaño/duración/resolución y verificar `python3 channel/scripts/local_list.py channel/videos/raw` lista el mp4 de 3.1 GB
- [x] 3.2 Agregar a TUI Home `Preparar raw -> exports/` + pantallas `RawList`/`ProcessForm`/progreso (`progreso:` por stderr) + mensaje final con ruta, y verificar `mise run channel:pick` muestra la opción, procesa con progreso y el MP4 aparece luego en `Subir video de exports/`
- [x] 3.3 Verificación integrada punta a punta (en pieza de 1 min a pedido, no el raw completo): procesar a `exports/2026-12-04_gameplay_<titulo>.mp4`, validar ffprobe (1440p, yuv420p, aac 48k, faststart), confirmar `git status --porcelain` no lista video ni `.secrets/` y borrar los MP4 de prueba
