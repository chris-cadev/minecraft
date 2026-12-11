# Tasks: channel-chapters-signals

## 1. Anclas EDL con remap (puro Python, sin ffmpeg)

- [x] 1.1 `source_to_output(keeps, cuts, t)` en `chapters.py`: remapeo raw→exports con snap al siguiente keep; test unitario con keeps reales del EDL de Capturando Vacas
- [x] 1.2 Flag `--anchors EDL.json` + validación de frescura (`duration_keep` ≈ duración mp4 ±2s; si no, ignorar con aviso)
- [x] 1.3 Merge anclas-primero en `pick_boundaries` con dedupe `min_gap` (gana el pico salvo ancla única en hueco ≥2.5×target)
- [x] 1.4 `prefill.py` pasa `--anchors <video>.edl.json` solo si existe el hermano (mismo patrón que `--from-file`)

## 2. Señales nuevas en la misma pasada + spike

- [x] 2.1 Agregar `scdet` (`s=1`, umbral inicial `t=15`) y `astats` RMS al comando ffmpeg; parseo stderr/pipe con el patrón existente; exponer series en `--dump-scores`
- [x] 2.2 Reglas difusas nuevas (4–6): `corte_duro` solo suma en conjunto (nunca crea frontera solo, tope 0.9); `energia` valle/muerto/pico con bandas relativas al RMS mediano
- [x] 2.3 Spike en Capturando Vacas: confirmar `t=15` (o ajustar), verificar fracción saturada no sube en `--dump-scores`, diff de fronteras con/sin `--anchors`
- [x] 2.4 Suite sin-regresión: misma corrida sin `--anchors` → diff de fronteras vacío; `openspec validate`
