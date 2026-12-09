# Design: add-chapter-llm-traceability

## Context

Ver `proposal.md` — Why. Estado: `chapters.py` decide fronteras (difusa), extrae N stills (`grab_frame`), titula en un lote VLM (`vlm_titles`) y parsea `N: título`; `--dump-scores` ya vuelca scores sueltos. Nada de eso persiste junto: si un título sale mal no se sabe si falló señal, prompt, modelo o parseo. Restricciones: stdlib + ffmpeg/ffprobe, traza opt-in, nunca secretos (regla ya usada en `fix-whitelist-apply-traceability`: loguear detalle, jamás credenciales).

## Goals / Non-Goals

**Goals:**
- `--trace DIR` por corrida con todo lo necesario para auditar sin re-correr.
- Reutilizar `--dump-scores` como `scores.json` de la traza (no dos mecanismos).

**Non-Goals:**
- Visor TUI de trazas; basta el filesystem + `nvim`/`cat`.
- Comparación automática entre corridas (la evaluación contra beats sigue manual asistida).
- Trazar la pasada ffmpeg cruda (GBs); solo señales ya computadas.

## Decisions

- **Layout fijo por corrida**: `run.json`, `scores.json`, `frames/fNN-MM-SS.jpg`, `vlm-request.json` (prompt + modelo + lista de frames por índice, imágenes por referencia, nunca base64 inline), `vlm-response.txt`, `chapters.txt` + `chapters.json`. Alternativa un solo JSONL con todo inline descartada: base64 de N frames lo hace ilegible y gigante.
- **`run.json` con tiempos por paso** (`probe`, `analyze`, `pick`, `stills`, `vlm`, `parse`) + entradas (video, duración, N, gap, modelo, host del endpoint sin credenciales, about orígen: flag/auto/ninguno) + decisiones (cuántas fronteras por greedy vs cobertura, cuántos títulos con marcador). Alternativa log de texto libre descartada: JSON lo hace comparable con `diff`.
- **Stills a 640px JPEG (los mismos que ve el modelo)**: pesan KBs; son la evidencia de "qué vio". Alternativa re-extraer a demanda descartada: exige re-correr ffmpeg y puede diferir por redondeo de seek.
- **`prefill --trace-dir` solo reenvía**: `prefill` no genera traza propia; pasa el dir a `chapters.py` y anota la ruta en su JSON de salida (`"trace": DIR`). Alternativa traza separada de prefill descartada: duplica y confunde.
- **Sin secretos por construcción**: se guarda `CHAPTERS_VLM_URL` sin userinfo/query y nunca `*_KEY`/`*_TOKEN` aunque existan en env. Se verifica con el mismo leak-grep del repo antes de cerrar.

## Risks / Trade-offs

- [Traza junto al video en disco externo] → el usuario elige DIR; por defecto nada se escribe, así que `exports/` no se ensucia salvo pedido explícito.
- [VLM responde con formato inesperado y el parseo inventa títulos] → `vlm-response.txt` cruda + `chapters.json` final permiten ver exactamente qué se perdió en el parseo; ya existe fallback a marcadores.
- [Frames de contenido sensible en disco] → son frames del propio video del usuario; mismo nivel de sensibilidad que el mp4; documentado, sin borrado automático.

## Migration Plan

1. Agregar `--trace` a `chapters.py` (+ reuso de `--dump-scores`) y `--trace-dir` a `prefill.py`.
2. Verificar con video sintético + corrida real corta que la traza permite re-titular offline (re-parseo de `vlm-response.txt`).
3. Rollback: borrar flags; nada persiste por defecto.
