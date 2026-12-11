# Tasks

## 1. Conversor Resolve (`channel/scripts/resolve_markers.py`)

- [x] 1.1 Crear `resolve_markers.py` stdlib (port de la referencia: `parse_edl` sabores `|C:|M:|D:` + nota libre, `parse_edit_index_csv` con `Source/Record In` + `Notes/Name`, `read_text` BOM-safe) y verificar con `python3 channel/scripts/resolve_markers.py "<CSV real>" --title "[GAMEPLAY] Contruyendo Casa, Cimientos 20261211 Otro Server"` que stdout trae las 4 líneas del ejemplo.
- [x] 1.2 Fijar salida `HH:MM:SS` siempre 2 dígitos, offset auto (≥1h ⇒ resta 1h), frames truncados, `00:00:00` = `--title`/stem y avisos stderr (`<3` capítulos, `<10s`) y verificar con EDL mínimo moderno, EDL viejo y CSV que truncan (`:56`→`:09`) y que `00:00:00` se inserta/reemplaza.

## 2. Backend `prefill.py`

- [x] 2.1 Ramificar `resolve_chapters()` por sufijo (`.edl`/`.csv` → conversor con `title` del video; `.txt` igual; resto video + aviso `trace-dir se ignora` como en `.txt`) y actualizar `--help` de `--chapters`, y verificar con `prefill.py <mp4> --write --chapters <csv> --template gameplay` que el `.toml` trae los capítulos del ejemplo y que `.txt`/auto siguen igual.

## 3. TUI `MetaGenForm` (`channel/tui/src/index.tsx`)

- [x] 3.1 Agregar opción `Desde export de Resolve (.edl/.csv)` al Select `2) Capítulos`, reutilizar el paso path (título `Capítulos desde export de Resolve`, hint `.edl o .csv`, breadcrumb `home > metadata > capítulos`, `onBack` a `choose`, validación sufijo) y pasar a `gen()` como `--chapters`, y verificar con `mise run channel:pick` que un solo Select está activo, el copy es español claro y las validaciones YT existentes siguen bloqueando igual.

## 4. Tests, docs y aceptación

- [x] 4.1 Extender `channel/scripts/test_chapters.py` con fixtures inline (4 líneas del CSV real + EDL moderno + EDL viejo) que asertan salida exacta del ejemplo, `00:00:00` = título y hora 2 dígitos, y verificar con `python3 -m unittest channel.scripts.test_chapters -v`.
- [x] 4.2 Documentar la fuente Resolve en `channel/AGENTS.md` (dónde exportar en Resolve, qué acepta la TUI) y verificar que el texto describe el flujo real implementado.
- [x] 4.3 Aceptación end-to-end: desde `mise run channel:pick → Generar metadata → Desde export de Resolve` con el CSV real se genera el `.toml` con los capítulos del ejemplo, sin dependencias nuevas (`git status` limpio de videos/`.secrets`, `grep` de imports solo stdlib).
