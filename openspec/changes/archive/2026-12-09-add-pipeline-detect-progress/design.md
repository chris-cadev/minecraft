# Design

## Context

Ver `proposal.md`. Estado actual en `channel/scripts/process.py`:
- `detect_silences` / `detect_freezes` usan `subprocess.run(..., capture_output=True)`: dos pasadas ffmpeg (`-f null`) sin salida hasta terminar (minutos en raws grandes).
- Solo `run_ffmpeg_with_progress` (fase encode) emite `progreso: N%` a stderr con `-progress pipe:2` y parseo de `out_time_ms`; la TUI filtra líneas con prefijo `progreso:`.

## Goals / Non-Goals

**Goals:**
- Progreso por fase en la detección con el mismo protocolo, sin costo extra (el parseo ya existe).

**Non-Goals:**
- No barras gráficas ni ETA; no cambios al EDL, thresholds, corte o encode; no reescala de porcentajes globales.

## Decisions

1. **Reutilizar `Popen` + `-progress pipe:2` en detección.**
   - Los pases de detección ya decodifican todo el archivo (`-f null`), así que `out_time_ms / duración` es el % real sin trabajo adicional. Se generaliza el lector de progreso con etiqueta de fase: `progreso: detectando silencios 45%`, `progreso: detectando congelados 45%`, y el encode queda como `progreso: codificando 45%` (cambio de texto compatible: la TUI matchea por prefijo `progreso:`).
   - Alternativa descartada: thread/spinner indeterminado — no dice "dónde lleva", que es justo lo pedido.
2. **Capturar stderr del detector igual que hoy.**
   - El parseo de `silence_start/end` y `freeze_start/end` se mantiene sobre el stderr capturado; solo cambia `run` → `Popen` con lectura incremental + `-progress`. Sin `-nostats` no hay interferencia: `-progress pipe:2` va al mismo stderr que ya se lee.
3. **TUI: solo texto.**
   - `ProcessForm` ya muestra cualquier línea `progreso:`; basta distinguir la fase en el estado inicial ("Analizando silencios + congelados…") y dejar que las líneas con fase la reemplacen. Sin cambios de protocolo ni de componentes.

## Risks / Trade-offs

- [Risk] Intercalar `progreso:` entre logs de ffmpeg en stderr — ya es el comportamiento del encode; el parseo del detector usa regex sobre el texto completo, no por líneas de progreso. Mitigación: test comparando EDL antes/después.
- [Trade-off] Tres escalas 0-100 (audio, video, encode) en vez de una global — más simple y honesto que ponderar duraciones; la etiqueta de fase evita confusión.

## Migration Plan

- Cambio aditivo y local a `process.py` + texto TUI. Rollback: revertir esos hunks. Validación: `--dry-run` sobre pieza de 1 min mostrando fases, EDL idéntico al previo, y `mise run channel:process` sin regresión.

## Open Questions

- Ninguna.
