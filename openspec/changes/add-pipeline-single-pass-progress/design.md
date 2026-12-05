# Design

## Context

Ver `proposal.md`. Estado actual en `channel/scripts/process.py` (changes base):
- `detect_silences` / `detect_freezes`: dos pases `Popen` + `-progress pipe:2` con fases `detectando silencios` / `detectando congelados`, parseo por regex sobre stderr capturado en memoria.
- `run_ffmpeg_with_progress`: lector propio con etiqueta de fase, 0%/100% garantizados, encode con formato `progreso: N%` intacto.
- TUI `ProcessForm` muestra cualquier línea con prefijo `progreso:`; texto estático actual menciona "silencios + congelados".

## Goals / Non-Goals

**Goals:**
- Un solo pase de detección con una fase de progreso que incluya minuto actual y ETA por velocidad.
- Adoptar `better-ffmpeg-progress` solo donde aporta (progreso/ETA/log), sin cambiar EDL, corte, ni protocolo TUI.

**Non-Goals:**
- No barras rich/tqdm (la TUI es Ink de texto); no cambiar thresholds, padding, union OR ni normalización; no auto-instalar la dependencia.

## Decisions

1. **Un pase combinado `silencedetect` + `freezedetect`.**
   - Comando: `-vf freezedetect=... -af silencedetect=... -f null -` en una invocación. Las líneas vienen etiquetadas (`[silencedetect]`, `[freezedetect]`) y el emparejamiento start/end por orden se mantiene por familia.
   - Por qué: el decode de video domina el costo; el pase de audio era casi gratis pero duplicaba spawn, progreso y código. Una fase = progreso honesto y lineal.
   - Alternativa descartada: mantener dos pases y solo cambiar el lector — conserva el doble decode sin beneficio.
2. **Progreso vía `FfmpegProcess(quiet=True, on_progress=...)`, no lectura propia.**
   - `on_progress` entrega `secs, duration_secs, percentage, speed` por update; nuestro handler emite `progreso: analizando {pct}% {mm:ss}/{tt:tt} ETA {n}s` (ETA por `speed`, con fallback a regla de tres si `speed` es None/0).
   - El encode sigue con el lector propio actual (`progreso: N%`) para no tocar lo que ya funciona; la lib solo cubre detección.
   - Por qué no barra rich: rompería el protocolo de líneas que parsea la TUI.
3. **Intervalos desde el log de la lib, en ruta explícita.**
   - `ffmpeg_log_file=exports/<nombre>.ffmpeg.log` (nunca el default en CWD). Tras `run()`, se parsean `silence_*/freeze_*` del archivo con las mismas regex actuales; el log persiste como auditoría junto al EDL.
   - Fallo de ffmpeg → la lib lanza `FfmpegProcessError` con `returncode`; se traduce al `die()` accionable existente.
4. **Dependencia pineada y documentada, con guard.**
   - `import` protegido: si falta, `die()` con el `pip install better-ffmpeg-progress==7.1.0` exacto. Versión y hash documentados en el README del pipeline; sin lockfile en el repo se registra el pin como contrato.
   - `-y` siempre en detección (salida a null) para evitar el prompt interactivo de overwrite de la lib.

## Risks / Trade-offs

- [Risk] Emisión en ráfagas bajo carga (observado: 0% → 99%) → Mitigación: 0%/100% garantizados + heartbeat con elapsed/mm:ss; la lib no lo elimina (mismo stream), pero el formato lo hace visible.
- [Risk] Dueño único + árbol `rich` como superficie nueva → Mitigación: pin de versión, sin auto-update, uso acotado a detección.
- [Risk] La lib asume último arg = output y valida `-y/-n` → Mitigación: siempre `-y` en detección; tests verifican que no pide input.
- [Trade-off] Un pase único pierde aislamiento de fallos por filtro (antes se sabía cuál fase falló) → el log por familia de tags conserva el diagnóstico.

## Migration Plan

- Cambio local a `process.py` + una línea de texto TUI + docs pip. Rollback: revertir hunks (el lector propio del encode no se toca).
- Validación: `--dry-run` en pieza de 1 min con fase única 0→100 + minuto/ETA visibles; EDL idéntico al baseline de dos pasadas; `pip show` del pin; `git status` limpio de logs.

## Open Questions

- Ninguna.
