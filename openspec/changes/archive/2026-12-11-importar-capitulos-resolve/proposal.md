# Proposal

## Why

El flujo Generar metadata de la TUI hoy solo ofrece capítulos automáticos (detección costosa e imprecisa), desde `.txt` manual o sin capítulos. El editor ya marca capítulos reales en DaVinci Resolve, pero no hay forma de usar ese export: hay que re-escribirlos a mano. Importar markers de Resolve elimina la detección cuando hay intención editorial real.

## What Changes

- Nuevo conversor stdlib en `channel/scripts/` (p. ej. `resolve_markers.py`) que convierte Timeline Markers to EDL (sabores `|C:|M:|D:` y nota libre vieja) y Edit Index `.csv` → lista `HH:MM:SS Título` (hora siempre 2 dígitos, frames truncados a segundo, offset de timeline auto-detectado).
- Capítulo `00:00:00` = título del video (`--title` o stem del archivo); avisos a stderr si `<3` capítulos o alguno `<10s`.
- `prefill.py: resolve_chapters()` acepta `.edl`/`.csv` y los pasa por el conversor antes de armar la metadata. Nada cambia para `.txt` ni autodetección.
- TUI `MetaGenForm`: nueva opción `Desde export de Resolve (.edl/.csv)` en el Select `2) Capítulos` → paso de path como `txtpath` (acepta `.edl` y `.csv`) → `gen()` lo envía como `--chapters`. Copy en español claro, mismo breadcrumb/estilo, un solo Select activo a la vez.
- Tests en `test_chapters.py` (CSV real + EDL de ambos sabores + `00:00:00` = título) y `AGENTS.md` actualizado.

Ejemplo (CSV real): `00:00:00 [GAMEPLAY] Contruyendo Casa, Cimientos 20261211 Otro Server`, `00:01:09 Susto del mercader`, `00:01:22 Continuar ordenando`, `00:01:38 Recojer cultivo`.

## Capabilities

### New Capabilities

- `channel-resolve-markers`: conversión de exports de DaVinci Resolve (Timeline Markers EDL y Edit Index CSV) a capítulos YouTube `HH:MM:SS Título` con offset auto-detectado, título en `00:00:00` y avisos de validez.

### Modified Capabilities

- `channel-chapters`: `resolve_chapters()` / importación acepta `.edl`/`.csv` vía el conversor; `.txt` y autodetección sin cambios.
- `channel-pick-tui`: `MetaGenForm` ofrece `Desde export de Resolve (.edl/.csv)` con paso de path y validaciones existentes intactas.

## Impact

- Nuevo: `channel/scripts/resolve_markers.py` (stdlib, sin dependencias).
- Modificados: `channel/scripts/prefill.py`, `channel/tui/src/index.tsx` (`MetaGenForm`), `channel/scripts/test_chapters.py`, `channel/AGENTS.md`.
- Reutiliza `fmt_ts`/formato de `chapters.py` y lógica verificada de `/home/chris/Work/tools/resolve_edl_to_youtube.py` (port, no reinvención). Sin nuevas dependencias; validaciones YT/TUI existentes intactas.
