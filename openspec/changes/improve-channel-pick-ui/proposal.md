# Proposal

## Why

La TUI `channel:pick` funciona pero se ve plana y cuesta usarla con muchos videos: listas de una línea sin truncar, sin colores ni jerarquía, sin contadores de límites de YouTube y con progreso textual mínimo. Pulirla (plan A) + hacerla funcional (plan B: filtro, validación, mejor progreso) reduce errores de subida y tiempo por video sin cambiar la arquitectura.

## What Changes

- Tema visual marca Otro Server en `channel/tui/src/components.tsx`: headers con divisores, breadcrumb `home > …`, colores (verde `#9fd08a` acento, amarillo sin-toml, rojo peligro), truncado al ancho de terminal, ayuda de teclas consistente.
- Listas (`LocalList`, `MetaList`, `MetaAllList`, `RawList`, `RemoteList`): formato a dos líneas (nombre + meta dim), badge `[toml]`/`[sin toml]`, paginación o ventana por terminal, filtro por substring con `/`, atajos numéricos `1-9`.
- Formularios (`UploadForm`, `MetaAction`, `ProcessForm`): contadores de caracteres contra límites YT (título 100, descripción 5000, tags 500), validación previa con mensaje accionable, pasos numerados (`2/5`), confirmación con resumen recortado.
- Progreso (`UploadForm run`, `ProcessForm dry/run`): barra `████░░ %`, conserva línea `progreso:` del backend, muestra ETA/velocidad cuando el backend la reporte.
- Flujo metadata (`MetaGenForm`): colapsa `tpl -> caps -> txtpath` en una sola pantalla con opciones de capítulos (auto/txt/sin) + template; mantiene edición externa en nvim vía `suspendTerminal`.
- Revisión de copy visible (títulos + ayudas): quita jerga interna del TUI y `--help` (p. ej. `difusa liviana` → `automáticos del video`), unifica `pisar/sobreescribe/reemplazar` a `sobrescribir`, traduce `dry-run` a `vista previa de cortes`, y valida títulos `[SERIE] … | Otro Server` en 2–4 palabras, Tijuana casual, sin tecnicismos.
- Sin cambios al backend `channel/scripts/*.py` salvo parseo de progreso si hace falta; sin cambios a Brand/copy/checklists.

## Capabilities

### New Capabilities
- `channel-pick-tui`: comportamiento observable de la TUI de subir/preparar/gestionar videos (listas, formularios, progreso, navegación y mensajes), incluyendo tema, filtro, validación de límites YT y confirmaciones.

### Modified Capabilities
_(ninguna — no hay spec existente para la TUI)_

## Impact

- Afecta `channel/tui/src/index.tsx`, `channel/tui/src/components.tsx`; opcional menor en `channel/scripts/prefill.py`/`process.py`/`upload.py` solo para exponer progreso estructurado.
- Sin impacto en servidor PaperMC, web `www/`, ni credenciales `.secrets/`. Riesgo bajo: cambio solo de presentación + validación cliente; la API de YouTube se sigue llamando igual.
