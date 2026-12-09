# Tasks: channel-chapters-anti-saturation

## 1. Normalización relativa + desempate

- [x] 1.1 Normalizar cambio visual por percentil del video (`clip(diff/p95, 0, 1)`, suelo anti-ruido); quitar divisor fijo
- [x] 1.2 Desempate por magnitud cruda a igual score (tolerancia 1e-9) en el voraz, nunca por orden de llegada
- [x] 1.3 Re-correr Capturando Vacas con `--trace` y comparar contra la corrida base: fracción saturada 29%→11%, rachas empatadas ≤3s, fronteras en picos distinguibles (el pico de 88s compite)

## 2. Verificación

- [x] 2.1 `openspec validate` + prueba offline (`--check`, `--from-file`, `--no-trace` idéntico) sin regresiones
