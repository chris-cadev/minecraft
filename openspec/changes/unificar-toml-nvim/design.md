# Design

## Context

Ver `proposal.md` (Why). Estado actual: `UploadForm` (`channel/tui/src/index.tsx:96-160`) corre `prefill.py file.name` (path relativo que nunca resuelve el sidecar), muestra un formulario custom de 4 pasos, y al confirmar sube con `upload.py --from-file` si `has_meta` (snapshot de la lista) era true — descartando el formulario — o con los campos del formulario si era false. El backend ya tiene todo lo necesario (`prefill.py` lee/genera/valida, `upload.py --from-file`, `manage.py metadata --from-file`); solo la TUI de subida no lo usa bien. `MetaGenForm` ya demuestra el patrón bueno (generar → `suspendTerminal` + nvim → volver).

## Goals / Non-Goals

**Goals:**
- Un solo flujo de subida: asegurar toml → nvim siempre → puerta de validación → confirmar readonly → `--from-file`.
- Cero ediciones perdidas y cero sobrescrituras silenciosas en esta ruta.
- Reusar backend y patrones existentes, sin nuevos scripts.

**Non-Goals:**
- Ruta de edición de publicados (`MetaAction`/`MetaFileAction`) — otro cambio.
- Selectores de archivos para paths (thumbnail, capítulos) — otro cambio.
- Eliminar el `TextInput` multilínea de `components.tsx` — queda sin uso en subida, pero su limpieza es opcional y no cambia comportamiento.

## Decisions

1. **Una sola llamada de lectura fresca en vez de `has_meta` + prefill relativo.** Al entrar al flujo se corre `prefill.py <abspath-del-mp4>` (nuevo: siempre path absoluto, nunca `file.name`). Si el JSON trae `"from"`, el toml existe y su contenido es lo que se muestra; si no, es preview de template y se sabe que hay que generar. Esto mata dos pájaros: el bug del path y el snapshot viejo de `has_meta`.
   - Alternativa descartada: re-correr `local_list.py` al confirmar. Más pesado (ffprobe por archivo) para lo mismo.

2. **Generación solo cuando falta, nunca `--force` en subida.** Si el toml no existe, se reutiliza el selector template+capítulos de una sola pantalla (mismo que `MetaGenForm`: Resolve `.edl/.csv` primero, `.txt`, sin capítulos) y `prefill.py --write` sin `--force`. Si existe, no se toca.
   - Extraer helpers compartidos (`ensureToml`, `openTomlInEditor`, `validateToml`) en vez de duplicar la lógica entre `MetaGenForm` y el nuevo `UploadForm`. Alternativa (duplicar) descartada: ya hay dos flujos que hacen casi lo mismo y divergieron — esa divergencia es la causa raíz de este cambio.

3. **nvim siempre, con el patrón probado.** `suspendTerminal` + `Bun.which('nvim') ?? $EDITOR/vi` (igual que `MetaGenForm`), siempre después de asegurar el toml y antes de validar. Sin atajo de "subir directo": decisión cerrada con el usuario.
   - Si el editor sale con código != 0 o el archivo queda inválido, se vuelve al resumen con el error visible, no se avanza.

4. **Puerta de validación local antes del confirm.** Dos chequeos sobre el toml, ambos sin red: `prefill.py --check` (placeholders `{{...}}` y marcador `[ESCRIBE AQUÍ`) más límites YT (título 100, descripción 5000, tags 500) reutilizando `YT_LIMITS`/`validate*` de `components.tsx` contra el JSON que devuelve la llamada de lectura. Bloquea con mensaje accionable que nombra el campo (título/tags/cuerpo). Alternativa descartada: dejar que falle la API — feedback tardío y en inglés.

5. **Confirm readonly + `--from-file` siempre.** El resumen muestra archivo, título, `n/límite`, privacidad y fuente (`Usa <path>`). La subida invoca `upload.py <mp4> --from-file <toml>` sin campos del formulario (el formulario ya no existe). Los textos mentirosos se reemplazan por el path real del toml usado.

## Risks / Trade-offs

- [Riesgo] Usuario deja placeholders sin rellenar en nvim → Mitigación: la puerta `--check` bloquea con el nombre del placeholder antes de subir.
- [Riesgo] Terminal sin nvim ni `$EDITOR` → Mitigación: fallback a `vi` (patrón existente en `meta.resolve_editor`); si no hay TTY, mensaje "ábrelo a mano: <path>".
- [Riesgo] Toml generado queda huérfano si el usuario abandona (Esc) tras generarlo → Mitigación: aceptado, es el artefacto deseado junto al mp4; la próxima vez el flujo lo encuentra y lo abre.
- [Trade-off] Un paso más (nvim obligatorio) vs cero ambigüedad. Decidido a favor de nvim siempre.
- [Trade-off] `components.tsx` conserva código multilínea sin uso en subida. Se deja; quitarlo es limpieza sin valor de comportamiento.

## Migration Plan

- Cambio solo-TUI, sin migración de datos: los `.meta.toml` existentes se respetan tal cual.
- Rollback: revert del commit; el backend no cambia.
- Tras implementar: `mise run channel:pick` recorrido manual (video con toml y sin toml), más `openspec validate --change unificar-toml-nvim`.

## Open Questions

Ninguna que cambie specs o tareas. Detalle menor para implementación: nombre y ubicación de los helpers compartidos (a gusto del implementador).
