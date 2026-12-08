# Design: channel-chapters-signals

## Context

Ver `proposal.md` — Why. Estado actual: `chapters.py` corre una pasada ffmpeg (`scale=320:-2,fps=2` a pipe rawvideo gray + `silencedetect=noise=-35dB:d=1.0`) y fusiona 3 señales en `fuzzy_score(visual, silencio, espac)` con reglas Sugeno (~10 reglas); `pick_boundaries` aplica `min_gap()` (`CHAPTERS_MIN_GAP`, default 30, piso 10) y cobertura de huecos ≥2.5×target. `process.py` escribe `<video>.edl.json` junto al mp4 con `keeps`/`cuts` en tiempo raw. Contraint fuerte: 1 decode, 0 archivos intermedios, stdlib + ffmpeg.

## Goals / Non-Goals

**Goals:**
- Anclas con mapeo de timelines exacto y testeable sin video (función pura).
- scdet + energía en el mismo comando ffmpeg, parseados del mismo stderr/pipe pattern que ya existe.
- Reglas nuevas acotadas (~14–16 totales), cada una justificable con un caso.

**Non-Goals:**
- Reescribir el motor difuso (triangular + Sugeno se queda).
- Auto-calibración de umbrales (quedan fijos con defaults; spike solo los mide).
- Tocar scoring de títulos, VLM, TUI o `.toml`.

## Decisions

- **Remap como función pura `source_to_output(keeps, cuts, t)`** con snap al siguiente keep si `t` cae en corte; testeable con el EDL real de Capturando Vacas (keeps publicados). Alternativa: remapear en `process.py` y guardar `keeps_out` en el EDL (descartada: duplica estado y rompe EDLs ya escritos).
- **`scdet` como 4ta entrada `corte_duro` [0,1] por cercanía temporal** (1.0 en el corte, decay lineal a 0 en ±2s), no binario: un hard cut aislado sin silencio ni cambio no debe crear capítulo solo. Umbral inicial `t=15` (punto medio del rango útil 10–30), a confirmar en spike contra Capturando Vacas.
- **Energía continua vía `astats` (RMS por ventana) en vez de ebur128**: ebur128 exige ventana loudness con sobrecarga de parsing; `astats` con `metadata=1` escupe RMS por frame, mismo patrón de parseo que `silencedetect`. Bandas iniciales: valle < −45dB, muerto < −60dB, pico > −12dB relativo al RMS mediano del video (relativo, no absoluto: cada video calibra su propio piso, igual que el p95 visual del change anti-saturación).
- **`--anchors` explícito + autodiscovery del hermano**: `prefill.py` pasa `--anchors <video>.edl.json` solo si existe (mismo patrón que `--from-file`); invocación directa de `chapters.py` lo pide explícito. Alternativa autodiscovery siempre (descartada: sorprende cuando el EDL es de otra versión del video).
- **Orden de merge: anclas primero, picos después, dedupe por `min_gap` prefiriendo el pico con mejor score salvo que el ancla sea el único representante de su hueco ≥2.5×target** (ahí gana el ancla: es contenido garantizado, no heurística). Esto evita que un pico ruidoso desplace un reinicio real de acción.

## Risks / Trade-offs

- [EDL de otro corte (stale) remapea mal] → Mitigación: validar que `duration_keep` del EDL ≈ duración del mp4 (±2s); si no cuadra, ignorar EDL con aviso. El snap + tolerancia evitan capítulos fantasma.
- [scdet ruidoso en gameplay con cámara en movimiento] → Mitigación: `corte_duro` solo suma vía regla conjunta (requiere silencio o cambio cercano); nunca crea frontera por sí solo. Spike lo confirma o ajusta `t`.
- [Reglas nuevas reintroducen saturación] → Mitigación: consecuentes máximos 0.9 para combinaciones nuevas (el 0.95 queda reservado a visual+silencio); verificar en `--dump-scores` que la fracción saturada no suba vs la corrida base.
- [Regresión en videos sin EDL] → Mitigación: suite de comparación antes/después sobre Capturando Vacas sin `--anchors`; el diff de fronteras debe ser vacío.

## Migration Plan

1. Implementar remap + `--anchors` (puro Python, testeable sin ffmpeg) → verificar contra EDL real.
2. Agregar `scdet` + `astats` al comando ffmpeg + 4–6 reglas → spike de umbrales en Capturando Vacas.
3. `prefill.py`: pasar `--anchors` solo si existe el EDL hermano.
4. Rollback: quitar flags/reglas; cada pieza es aditiva y el comportamiento sin `--anchors` queda bit-identical (verificado por test).

## Open Questions

(none — los umbrales van a spike con criterio de aceptación definido en tasks, no son decisiones abiertas)
