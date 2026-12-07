# Design: channel-chapters-anti-saturation

## Context

Ver `proposal.md` — Why. Estado: `chapters.py` normaliza el cambio visual con divisor fijo (`diff/40`, tope 1.0) y desempata por orden de llegada (sort estable). En Capturando Vacas eso satura el 29% de las muestras al techo 0.75 y las fronteras tempranas salen a múltiplos exactos de 30 por aritmética del gap, no por picos. Restricciones: stdlib + ffmpeg/ffprobe, sin flags nuevos, sin cambiar CLI ni traza.

## Goals / Non-Goals

**Goals:**
- "alto" relativo a cada video (percentil de su propia distribución de diffs).
- Cero empates estructurales: a igual score difuso gana mayor cambio crudo.
- Misma salida observable (formato txt/json, traza, `.toml`) — solo cambia *dónde* caen las fronteras.

**Non-Goals:**
- Cambiar reglas difusas, consecuentes o el techo 0.75 (con discriminación real, el techo deja de ser problema).
- Re-entrenar nada; la normalización es estadística del propio video.
- Tocar VLM, prompts, TUI o prefill.

## Decisions

- **Percentil sobre la serie completa (dos pasadas de lectura, un solo decode)**: la pasada ffmpeg ya existe; se guardan los diffs crudos en memoria (~2 floats/s, insignificante) y se normaliza con p95 del video: `visual = clip(diff / p95, 0, 1)`. Alternativa ventana deslizante descartada: mete estados y bordes; el video completo ya está en memoria de todos modos. Alternativa mantener /40 con tope adaptativo descartada: sigue siendo un umbral absoluto disfrazado.
- **Desempate por magnitud cruda en el voraz**: a igual score (tolerancia 1e-9), se ordena por diff crudo descendente antes que por tiempo. Alternativa timestamp aleatorio con semilla descartada: no determinista para el usuario aunque sea reproducible en código.
- **Sin flags**: percentil fijo p95, sin perillas nuevas (coherente con "cero flags de ajuste" de la capacidad).
- **Validación contra la traza existente**: re-correr Capturando Vacas y comparar `scores.json` (fracción saturada, picos empatados) y fronteras vs la corrida base guardada. La traza hace de fixture: no se necesita ver el video.

## Risks / Trade-offs

- [Video casi estático (tutorial de comandos) con p95 ≈ 0] → división por ~0 dispara ruido a 1.0: mitigación con suelo `p95 = max(p95, epsilon)` donde epsilon equivale al viejo /40 en la práctica (p95 mínimo = 5.0 en diff medio); documentado en código.
- [Video con un solo corte brutal (fade a negro)] domina p95 y aplasta el resto → aceptado: ese corte *es* lo más importante del video; el resto se ordena relativo a él, que es lo correcto narrativamente.
- [Cambian fronteras de corridas anteriores] → esperado y deseado; los `.meta.toml` ya generados no se tocan solos, solo nuevas corridas.

## Migration Plan

1. Cambiar normalización + desempate en `chapters.py`; nada más se toca.
2. Re-correr Capturando Vacas con `--trace` y comparar trazas (saturación, empates, fronteras).
3. Rollback: revert de un archivo; sin migración de datos (la traza vieja sigue legible).
