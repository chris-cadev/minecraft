# Proposal

## Why

La detección automática de capítulos (una pasada + VLM) resultó costosa e imprecisa y no hay backend mejor a la vista; el flujo editorial real ya es el export de Resolve. Pausar auto y dejar CSV como prioridad evita vender una opción rota y rescata lo aprendido como spike rehacible.

## What Changes

- **BREAKING** Se retira `Automáticos del video` del flujo Generar metadata (TUI `MetaGenForm`): las opciones quedan `Desde export de Resolve (.edl/.csv)` primero, `Desde archivo .txt` y `Sin capítulos`.
- **BREAKING** `prefill.py --chapters VIDEO` (rama autodetección + VLM/traza) deja de detectar y devuelve error accionable que dirige al `.csv` de Resolve; `.txt` y `.edl`/`.csv` siguen intactos.
- Se declaran CSV/Resolve como fuente prioritaria y se norman en el flujo las heurísticas pre-IA rescatadas: mínimo 3 capítulos, mínimo 10s por capítulo, truncado a segundo, offset de timeline auto-detectado, `00:00:00` = título del video, orden ascendente con avisos a stderr sin bloquear.
- Nuevo spike `docs/spikes/capitulos-auto-2026-12.md` (Diátaxis: Explanation + How-to para rehacerlo + Reference a params/código) con lo alcanzado hasta el corte, para retomarlo con mejor tecnología.
- Equilibrio YAGNI/DRY/WET: se quita el cable muerto del flujo pero se conserva lo compartido y reutilizable (`parse_txt`, formato, validaciones); `chapters.py` queda fuera del flujo sin duplicar lógica en el conversor Resolve.

## Capabilities

### New Capabilities

- Ninguna (este change solo retira comportamiento y documenta el spike; el conversor Resolve vive en `importar-capitulos-resolve`).

### Modified Capabilities

- `channel-chapters`: se retira la detección automática + titulado VLM del flujo y se declara CSV/Resolve como fuente prioritaria con las heurísticas heredadas.
- `channel-pick-tui`: `MetaGenForm` ya no ofrece `auto`; CSV/Resolve queda primera opción con validaciones existentes intactas.

## Impact

- Modificados: `channel/scripts/prefill.py` (rama video → error accionable), `channel/tui/src/index.tsx` (`MetaGenForm`: quitar `auto`, reordenar), `channel/scripts/test_chapters.py` (quitar/actualizar tests de auto del flujo), `channel/AGENTS.md` (documentar CSV primero + auto pausado).
- Nuevo: `docs/spikes/capitulos-auto-2026-12.md` (Diátaxis).
- Sin tocar: conversor Resolve (`importar-capitulos-resolve`), `.txt`, inyección al `.meta.toml`, validaciones YT. Se aplica después de (o junto con) `importar-capitulos-resolve` para no dejar el flujo sin fuente editorial.
