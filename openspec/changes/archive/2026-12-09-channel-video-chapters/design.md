# Design: channel-video-chapters

## Context

Ver `proposal.md` — Why. Estado actual: `channel/scripts/process.py` detecta silencios/congelados para cortar (no genera capítulos); `prefill.py --write` genera `.meta.toml` con líneas de capítulos de ejemplo; el pipeline de lab (`yt-chapters` + LM Studio, 7GB venv, GPU) genera capítulos buenos pero fuera del repo. Restricciones del repo: scripts en stdlib + ffmpeg/ffprobe (ya requeridos por `process.py`), videos en disco externo vía symlink, TUI Ink invoca scripts por `Bun.spawn`, tono de placeholders `[ESCRIBE AQUÍ ...]` ya establecido y bloqueado por `--check`.

## Goals / Non-Goals

**Goals:**
- `chapters VIDEO` standalone: entra un archivo, salen capítulos en su timeline, sin config ni perillas.
- Una sola pasada ffmpeg; nada guardado (frames a pipe, no a disco).
- VLM solo titula N frames de frontera vía endpoint OpenAI-compatible por env var.

**Non-Goals:**
- Edición de video, re-encode o cortes (eso sigue en `process.py`).
- Remapeos raw↔exports: el timeline siempre es el del input.
- Afinar detectores por serie; una sola configuración global.

## Decisions

- **Señales en una pasada (`signalstats` + `astats`/`silencedetect`)**: un solo `ffmpeg -i` con filtros que escurren metadatos a `stderr`/pipe; frames chicos a pipe crudo para diff de luma. Alternativa (extraer frames a disco como lab) descartada: 132MB por video y doble I/O.
- **Motor difuso propio (~30 líneas, triangular + centroide)**: entradas cambio-visual, bajón-audio, tiempo-desde-corte; salida score de frontera. Alternativa `scikit-fuzzy`/numpy descartada: rompe stdlib-only y es overkill para 3×3 reglas.
- **Autobalance `N = clamp(D/45, 3, D/GAP)`, muestreo `F = D/(N×2)`** (`GAP` = `CHAPTERS_MIN_GAP`, default 30; `D < 3×GAP` → 0 capítulos): sin flags; las guardas crisp (00:00, ≥3, ≥GAP) se aplican DESPUÉS de la difusa, que solo ordena candidatos. Alternativa flags `--interval/--count` descartada: el usuario pidió cero perillas.
- **VLM batch único sobre N frames frontera**: 1-2 llamadas con los frames codificados, prompt "titula cada timestamp en español Tijuana casual, ≤6 palabras". Alternativa titular todo el muestreo descartada: multiplica llamadas sin mejorar fronteras.
- **Endpoint por env (`CHAPTERS_VLM_URL`, default `http://localhost:1234/v1`, modelo por `CHAPTERS_VLM_MODEL`)**: misma interfaz sirve LM Studio local y API hospedada; sin backend → títulos marcador. Alternativa hardcodear LM Studio descartada: amarra al setup de una máquina.
- **Fronteras en picos, nunca en cuadrícula**: la cuadrícula de muestreo (`F`) solo da resolución de análisis; la frontera se coloca en el máximo local del score interpolado a segundo nativo. Las guardas crisp solo descartan candidatas, nunca las recorren. Alternativa (cuantizar a múltiplos de 5/10s) descartada: produce cortes arbitrarios que caen a media escena, justo lo que se quiere evitar.
- **`--from-txt` como camino alterno, no fallback automático**: importar es determinista y testeable; la detección es heurística. El usuario elige explícito.

## Risks / Trade-offs

- [VLM titula mal o en inglés] → prompt con ejemplo + tope de palabras; el usuario corrige en nvim (flujo ya existente, costo minutos).
- [Señales ruidosas en gameplay oscuro/minas] → la regla tiempo-desde-corte garantiza N capítulos aunque la señal sea plana; peor caso = fronteras equidistantes tituladas a mano.
- [ffmpeg sin filtros en alguna build] → `probe` de capacidades al inicio; si falta `signalstats`, degradar a diff de frames a pipe (siempre disponible).
- [Video vertical/Short <30s] → 0 capítulos por construcción; documentado en spec.

## Migration Plan

1. Agregar `chapters.py` (+ difuso) sin tocar lo existente; `prefill --write --chapters` como flag nuevo.
2. Paso opcional en TUI `MetaGenForm` detrás del flujo actual (si complica, queda fuera: terminal cubre el caso).
3. Rollback: borrar `chapters.py` vuelve a líneas de ejemplo; `.toml` ya generados no cambian.

## Open Questions

(none — backend local vs API quedó resuelto por env var)
