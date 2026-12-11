# Por qué se pausó la detección automática de capítulos (dic 2026)

> **Modo Diátaxis: Explanation.** Este documento explica *por qué* se retiró
> la autodetección del flujo y *cómo rehacerla* si aparece mejor backend.
> No es el flujo actual: hoy los capítulos entran por export de Resolve
> (ver `channel/AGENTS.md` → Capítulos desde Resolve).
> Changes: `importar-capitulos-resolve` (conversor Resolve, archivar primero),
> `retirar-capitulos-auto` (este retiro).

## Explanation: qué se intentó y qué se halló

El flujo `Generar metadata` ofrecía `Automáticos del video`: una sola pasada
liviana de ffmpeg sobre el mp4 (frames de 320px a 2fps + `silencedetect` /
`scdet` / `astats` en stderr) que producía 4 señales por instante —
cambio-visual, bajón-audio (silencio), tiempo-desde-corte y corte-duro +
energía — combinadas por un motor de puntaje suave (`fuzzy_score`) en
`channel/scripts/chapters.py`. El número de capítulos salía del autobalance
por duración (`N = max(3, round(duración / 45s))`, con `CHAPTERS_MIN_GAP`
default 30s como separación mínima). Los timestamps quedaban en el timeline
del video dado, a segundo nativo, nunca redondeados a rejilla.

El titulado era VLM en 2 pasadas sobre los frames de cada frontera: primero
describía lo que pasa, después titulaba en lote (`vlm_titles`, perfil
`CHAPTERS_LANG`, default `es`: español mexicano, Tijuana casual, primera
persona del presente, verbo de acción al inicio). Sin backend
(`CHAPTERS_VLM_URL`, default `http://localhost:1234/v1`) los títulos quedaban
como `[ESCRIBE AQUÍ ...]` y `prefill --check` los atora a propósito.

Hallazgos del corte (por eso se pausa):

- **Imprecisa y costosa para lo que aporta.** La pasada única + puntaje suave
  pone fronteras donde hay cambio audiovisual, no donde empieza una actividad
  narrativa; el editor ya marca eso en Resolve con intención real. Correr
  ffmpeg + VLM en el flujo alarga cada metadata y vende una opción rota.
- **El N desde duración no gobierna.** Derivar N capítulos desde la duración
  solo tenía sentido con detección; con importación editorial el N lo decide
  el editor en `Notes`. Las guardas útiles (`≥3` capítulos, `≥10s` por
  capítulo, truncado a segundo, offset auto, `00:00:00` = título, orden
  ascendente con avisos a stderr) se rescataron normadas en el importador
  (`channel/scripts/resolve_markers.py`), sin duplicar validadores.
- **Anclas EDL solo alimentaban la detección.** Los `keeps`/`cuts` remapeados
  (`source_to_output`, `load_anchors` con `EDL.json` de `process.py`) imponían
  inicios de keep como fronteras; sin auto no hay qué anclar. El `EDL.json`
  de `process.py` sigue existiendo para auditoría de cortes.

## How-to: cómo rehacerlo

Todo vive en `channel/scripts/chapters.py` (fuera del flujo, intacto) y su
suite de detección en `channel/scripts/test_chapters.py` (Reference, fuera
del flujo). Para reanimar el experimento:

```bash
# 1) Fronteras + títulos con traza (no tocar el flujo, solo auditar):
python3 channel/scripts/chapters.py VIDEO.mp4 --trace VIDEO.chapters-trace
ls VIDEO.chapters-trace   # run.json + scores.json + vlm-request.json + vlm-response.txt + chapters.txt/.json (+ frames/)

# 2) Solo fronteras (sin VLM, títulos marcador):
python3 channel/scripts/chapters.py VIDEO.mp4 --no-titles --format txt

# 3) Importar en vez de detectar (flujo actual, no es spike):
python3 channel/scripts/prefill.py VIDEO.mp4 --write --chapters markers.csv --template gameplay

# 4) Suite de detección (Reference del spike, fuera del flujo):
python3 -m unittest channel.scripts.test_chapters -v
```

Knobs que mueven el resultado:

- `CHAPTERS_MIN_GAP` (default 30; YouTube exige ≥10): separación mínima entre
  fronteras. `CHAPTERS_LANG` (`es` default, `en` soportado; otro valor avisa y
  cae a `es`): perfil de titulado (largo, voz, no-mezcla de idiomas).
- En código: `TARGET_LEN = 45.0` (largo objetivo por capítulo → N),
  `FRAME_FPS = 2.0` (resolución de análisis, NO rejilla), `FRAME_W = 320`,
  `SCDET_T = 15.0` (rango útil 10–30), `SCDET_DECAY = 2.0`,
  `ENERGY_FLOOR_DB = -60.0` / `ENERGY_PEAK_DB = -12.0`.
- `--anchors VIDEO.edl.json`: impone inicios de keep remapeados como
  fronteras (útil solo si el mp4 viene de `process.py` con ese sidecar).
  `--dump-scores`: vuelca la serie temporal de scores para auditar.
  `--about "línea"`: pista extra para el titulador (antes viajaba como
  `--about`/`--trace-dir` en `prefill.py`; hoy esos flags son inertes).
- Traza por corrida (`--trace DIR`): `run.json` (params + tiempos + N),
  `scores.json` (serie temporal), `vlm-request.json` / `vlm-response.txt`
  (las 2 pasadas), `chapters.txt` / `chapters.json`, frames de frontera.
- VLM: `CHAPTERS_VLM_URL` + `CHAPTERS_VLM_MODEL` (OpenAI-compatible,
  `.../v1/chat/completions`). Primera pasada describe frames, segunda titula
  numerado `i: ...` con fallback a líneas tal cual y relleno `MARKER`.

Camino de regreso al flujo (si el experimento supera a Resolve): re-abrir la
rama video en `prefill.py: resolve_chapters()` (hoy devuelve error accionable
que dirige al `.csv`), re-agregar `Automáticos del video` + paso `about` en
la TUI (`MetaGenForm` en `channel/tui/src/index.tsx`, hoy solo
resolve/txt/sin con un solo Select activo) y mover la suite de detección de
Reference a flujo con tests de aceptación YT (límites/contadores).

## Reference

- Código: `channel/scripts/chapters.py` (`fuzzy_score`, `pick_boundaries`,
  `source_to_output`/`load_anchors`, `vlm_titles`, `TARGET_LEN`,
  `FRAME_W`/`FRAME_FPS`, `SCDET_T`/`SCDET_DECAY`, `ENERGY_*`),
  `channel/scripts/process.py` (`EDL.json` con `keeps`/`cuts`),
  `channel/scripts/prefill.py` (rama video retirada → error accionable;
  `about`/`trace-dir` inertes), `channel/tui/src/index.tsx` (`MetaGenForm`
  sin `auto`/`about`), `channel/scripts/resolve_markers.py` (heurísticas
  heredadas: `≥3`, `≥10s`, truncado, offset auto, `00:00:00` = título).
- Params/env: `CHAPTERS_MIN_GAP`, `CHAPTERS_LANG`, `CHAPTERS_VLM_URL`,
  `CHAPTERS_VLM_MODEL`, `CHAPTERS_GAME` (ancla de vocabulario).
- Artefactos: `EDL.json` (`keeps`/`cuts` de `process.py`), traza
  `<video>.chapters-trace/` con `run.json`, `scores.json`,
  `vlm-request.json`, `vlm-response.txt`, `chapters.txt`, `chapters.json`.
- Patrón de este doc: `docs/spikes/landing-ttfb-2026-12.md` (Explanation) +
  `docs/spikes/landing-ttfb-diagnostico-2026-12.md` (How-to).
- Estado: `chapters.py` y su suite quedan fuera del flujo pero intactos como
  Reference ejecutable; el flujo solo acepta Resolve (`.edl`/`.csv`),
  `.txt` o sin capítulos.
