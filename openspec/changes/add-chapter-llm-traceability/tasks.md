# Tasks: add-chapter-llm-traceability

## 1. Traza por corrida en `chapters.py`

- [x] 1.1 Flag `--trace DIR`: layout fijo (`run.json`, `scores.json`, `frames/`, `vlm-request.json`, `vlm-response.txt`, `chapters.txt`+`chapters.json`); reutilizar `--dump-scores` como `scores.json`
- [x] 1.2 `run.json` con entradas, parámetros efectivos, tiempos por paso y conteos (fronteras greedy vs cobertura, títulos con marcador); URL sin credenciales, jamás `*_KEY`/`*_TOKEN`
- [x] 1.3 Verificar que sin `--trace` no cambia nada (mismo stdout, cero archivos extra) + leak-grep de la traza

## 2. Integración y verificación

- [x] 2.1 `prefill.py --trace-dir DIR`: reenvía a `chapters.py` y anota la ruta en su JSON de salida
- [x] 2.2 Corrida real corta con `--trace` y auditoría posterior solo con la traza (re-parseo offline de `vlm-response.txt` sin re-correr VLM)
