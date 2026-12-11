# Design

## Context

Ver `proposal.md` (Why). Estado actual: `prefill.py: resolve_chapters()` distingue `.txt` (vía `chapters.parse_txt`) vs video (subproceso `chapters.py` con autodetección + VLM + `--trace-dir`/`--about`) y `MetaGenForm` ofrece `auto/txt/no` con pasos `choose → txtpath/about → gen()`. Este change se aplica después de (o junto con) `importar-capitulos-resolve`, que ya suma la rama `.edl`/`.csv`. Referencia de spike: `docs/spikes/landing-ttfb-2026-12.md` (patrón Diátaxis Explanation + How-to) y `docs/spikes/` como hogar.

## Goals / Non-Goals

**Goals:**
- Dejar CSV/Resolve como única fuente editorial del flujo, con heurísticas pre-IA normadas y error accionable cuando se intente auto.
- Documentar auto como spike rehacible (Diátaxis) en vez de borrar el conocimiento.
- Balance YAGNI/DRY/WET: quitar cable muerto del flujo sin duplicar ni dejar helpers rotos.

**Non-Goals:**
- Borrar `chapters.py` ni su suite de detección; queda fuera del flujo pero intacto para el spike/Reference.
- Re-titular con VLM lo importado; cambiar inyección al `.meta.toml`, `.txt` o validaciones YT.

## Decisions

- **Retiro solo del flujo, no del archivo.** `prefill.py` rama video → `die("autodetección pausada: usa el .csv de Resolve (ver docs/spikes/capitulos-auto-2026-12.md)")`; se eliminan del flujo `about`/`trace-dir` VLM. Alternativa (borrar `chapters.py` + tests auto) — se descarta: rompería `parse_txt`/`fmt` compartidos y el spike perdería su Reference ejecutable.
- **TUI: quitar `auto` y reordenar.** `Select 2)` queda `Desde export de Resolve (.edl/.csv)` primero, luego `Desde archivo .txt`, `Sin capítulos`; se retira el paso `about` y el `caps='auto'`. Alternativa (dejar `auto` oculta/deprecada) — se descarta: YAGNI, vende una opción rota y complica el foco único del Select.
- **Spike Diátaxis en `docs/spikes/capitulos-auto-2026-12.md`.** Explanation (qué se intentó: pasada única, puntaje suave, VLM 2 pasadas + dedup; hallazgos: impreciso/costoso, N desde duración, guardas que no mueven) + How-to (cómo rehacerlo: comandos, thresholds, `CHAPTERS_MIN_GAP`/`CHAPTERS_LANG`, traza) + Reference (archivos, params, EDL `keeps/cuts`, `run.json`/`scores.json`/`vlm-*`). Alternativa (`channel/docs/`) — se descarta: no existe y `docs/spikes/` ya es la convención con modo Diátaxis.
- **Heurísticas rescatadas donde ya viven.** `≥3`, `≥10s`+aviso, truncado, offset auto, `00:00:00`=título y orden ya normados por el conversor Resolve; este change solo los declara prioritarios y quita la vía que los violaba (picos calculados). Sin duplicar validadores.

## Risks / Trade-offs

- [Doble change toca `prefill`/TUI junto con importar] → orden: importar primero (suma rama Resolve), este después (quita rama video); si se archiva al revés, rebasar el `Select` y `--help`.
- [Tests viejos de auto en `test_chapters.py`] → se actualizan a "rama video da error accionable"; la suite de detección pura (`fuzzy`, `remap`, `pick`) se conserva como Reference del spike, marcada fuera del flujo.
- [Usuarios que ya usaban `auto`] → el error y la TUI dirigen al `.csv`; el spike explica el porqué y el camino de regreso.
- [Solape de deltas con importar en `Importe de capítulos`] → este delta describe el estado final (txt+resolve, CSV primero, sin auto); archivar importar antes que este.

## Migration Plan

1. Archivar/aplicar `importar-capitulos-resolve` (existe rama Resolve). 2. Aplicar este: TUI sin `auto`, `prefill` video → error, spike publicado, `AGENTS.md` actualizado. 3. Verificar `mise run channel:pick → Generar metadata` solo ofrece resolve/txt/sin y el CSV real genera el `.toml` esperado. Rollback = revertir este change (reaparece `auto` tal cual, el spike queda como doc).

## Open Questions

Ninguna que cambie specs o tareas; el formato exacto del How-to del spike se fija al redactarlo (comandos ya conocidos de `chapters.py --help` y traza).
