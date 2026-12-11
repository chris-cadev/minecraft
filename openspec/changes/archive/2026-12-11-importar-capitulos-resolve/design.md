# Design

## Context

Ver `proposal.md` (Why). Estado actual: `prefill.py: resolve_chapters()` solo distingue `.txt` (vía `chapters.parse_txt` + `fmt_ts`) vs video (subproceso `chapters.py` con autodetección/VLM). `MetaGenForm` en `channel/tui/src/index.tsx` ofrece `auto/txt/no` con pasos `choose → txtpath/about → gen()` y un solo `Select` activo. Referencia verificada `/home/chris/Work/tools/resolve_edl_to_youtube.py` (stdlib: `parse_edl` ambos sabores, `parse_edit_index_csv`, offset auto, `00:00:00` = título, avisos stderr) vive fuera del repo y no se puede importar.

## Goals / Non-Goals

**Goals:**
- Importar markers Resolve como tercera fuente de capítulos en el mismo flujo `Generar metadata`, sin tocar `.txt` ni autodetección.
- Paridad con la referencia (mismos sabores EDL, CSV `Source In` + `Notes`, truncado a segundo, `HH:MM:SS` siempre, avisos `<3` / `<10s`).
- Cero dependencias nuevas, copy TUI en español claro, validaciones YT intactas.

**Non-Goals:**
- Re-titular con VLM lo importado; filtrar por color; soportar otros exports (OTIO, FCPXML); cambiar formato `.txt` o autodetección.

## Decisions

- **Nuevo `channel/scripts/resolve_markers.py` (stdlib, port — no import).** Alternativa: importar desde `/home/chris/Work/tools/` — se descarta (host-only, fuera del repo y del deploy). Se porta `EVENT_RE/M_RE/C_RE/TC_RE`, `parse_edl` (flavors `|C:|M:|D:` + nota libre), `parse_edit_index_csv` (candidatos `Record/Source In`, `Notes/Name`, primera columna con contenido), `parse_tc→seg` truncando frames, offset auto (todo ≥1h ⇒ resta 1h), sort + `00:00:00` = título. Formato propio `HH:MM:SS` siempre 2 dígitos (no se reutiliza `fmt_ts` tal cual porque ese omite hora si `<1h`; se alinea salida a spec).
- **`--title` = título del video, fallback stem.** `resolve_chapters()` crece a `resolve_chapters(origen, about="", trace_dir="", title="")`; `main()` le pasa el título ya derivado (`info`/limpio, mismo que irá al `.toml`) y el conversor usa `title or Path(input).stem`. Alternativa stem-del-`.edl` — se descarta (el `.edl` suele llamarse `markers.edl`). Nada cambia en firma para `.txt`/video salvo param opcional.
- **Rama por sufijo en `resolve_chapters()`.** `.edl`/`.csv` → `resolve_markers` (aviso `trace-dir se ignora` igual que `.txt`, sin VLM); `.txt` → igual que hoy; resto → video. `--help` de `--chapters` documenta los tres. `build_metadata`/inyección sin cambios.
- **TUI: opción `resolve` reutilizando el paso path.** `Select 2) Capítulos` suma `Desde export de Resolve (.edl/.csv)` (`value: 'resolve'`) → mismo componente que `txtpath` (título `Capítulos desde export de Resolve`, hint `.edl o .csv`, `onBack` a `choose`) → `gen(tpl,'resolve',path)`. Alternativa paso separado duplicado — se descarta (dos `TextInput`/`Select` compiten por foco; el comentario en código lo prohíbe). Validación mínima: no vacío + sufijo `.edl/.csv`, si no vuelve con mensaje.
- **Tests en `test_chapters.py` con fixtures inline.** Se importan 4 primeras líneas del CSV real + EDL mínimo de ambos sabores como strings en el test (no se commitea el CSV real ni se depende de `/mnt/Persist`). Aserciones: salida exacta del ejemplo, `00:00:00` = título pasado, hora 2 dígitos, offset auto ambos casos.

## Risks / Trade-offs

- [BOM/encoding del CSV de Resolve] → `read_text` prueba `utf-8-sig/utf-8/latin-1` como la referencia.
- [`fps` del timeline] → solo afecta resto de frames; al truncar a segundo el default 25 es suficiente, sin flag expuesto (la referencia lo demuestra: `:56` existe en 60fps pero no en 25 y se trunca igual).
- [`Name` vacía vs `Notes`, comas en títulos] → `csv.DictReader` + primera columna con contenido; títulos con `re.sub(r"\s+"," ")`.
- [Timeline que no arranca en hora cerrada] → heurística auto (≥1h ⇒ resta 1h) documentada; markers antes del inicio se fijan a 0 con aviso, igual que referencia.

## Migration Plan

Aditivo, sin migración: `mise run channel:pick → Generar metadata → Desde export de Resolve` con el CSV real genera el `.toml` del ejemplo; `python3 -m unittest channel.scripts.test_chapters` en verde; rollback = no usar la opción (las otras ramas no se tocan).

## Open Questions

- Ninguna que cambie specs o tareas; el default `fps=25` interno queda sin flag salvo que aparezca un export donde el truncado difiera (no observado en el CSV real).
