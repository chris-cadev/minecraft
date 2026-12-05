# Tasks

## 1. Pase único de detección vía lib

- [ ] 1.1 Instalar `better-ffmpeg-progress==7.1.0` con hash registrado y verificar `python3 -c "import better_ffmpeg_progress"` y `pip show better-ffmpeg-progress` reporta el pin
- [ ] 1.2 Agregar guard de dependencia en `process.py` (mensaje con el `pip install` exacto si falta) y verificar corriendo sin la lib instalada que falla accionable !=0
- [ ] 1.3 Combinar `detect_silences`/`detect_freezes` en un solo pase (`-vf freezedetect` + `-af silencedetect`, `-f null -`) vía `FfmpegProcess(quiet=True, on_progress=...)` con `ffmpeg_log_file` explícito en `exports/` y `-y` siempre, y verificar `--dry-run` en pieza de 1 min emite fase única `analizando` 0→100%
- [ ] 1.4 Emitir `progreso: analizando N% MM:SS/TT:TT ETA Ns` (ETA por `speed`, fallback a regla de tres) y parsear intervalos del log con las regex actuales, y verificar EDL idéntico al baseline de dos pasadas en la misma pieza

## 2. Integración y docs

- [ ] 2.1 Actualizar texto de fase en TUI (`Analizando…` con la línea recibida) y verificar con `bun build` + pty que `Preparar raw` muestra minuto/ETA sin romper el flujo
- [ ] 2.2 Documentar instalación pip + pin en `channel/videos/README.md` y verificar `mise run channel:process -- --dry-run` funciona con la lib instalada
- [ ] 2.3 Corrida completa en pieza de 1 min y verificar salida válida, log en `exports/` junto al EDL, `git status --porcelain` sin video/logs en el repo, y limpiar artefactos de prueba
