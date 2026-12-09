# Tasks

## 1. Progreso en detección

- [x] 1.1 Generalizar el lector de progreso de `process.py` con etiqueta de fase (`detectando silencios`, `detectando congelados`, `codificando`) manteniendo el prefijo `progreso:` y verificar `python3 channel/scripts/process.py --help` sigue igual
- [x] 1.2 Migrar `detect_silences`/`detect_freezes` a `Popen` + `-progress pipe:2` con reporte incremental y verificar `--dry-run` sobre pieza de 1 min emite fases 0→100% y el EDL es idéntico al previo
- [x] 1.3 Ajustar texto de fase en TUI `ProcessForm` (pantalla de análisis muestra la fase recibida) y verificar con `bun build` + pty que `Preparar raw` refleja `detectando silencios/congelados` sin romper el flujo existente

## 2. Verificación integrada

- [x] 2.1 Corrida completa sobre pieza de 1 min con progreso por las tres fases y verificar salida válida, EDL sin cambios vs baseline y `git status --porcelain` sin video ni `.secrets/`
