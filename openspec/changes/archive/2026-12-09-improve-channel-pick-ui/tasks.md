# Tasks

## 1. Tema base en components.tsx

- [x] 1.1 Añadir `Header`, `Badge`, `ProgressBar`, `truncate()` y paleta marca en `components.tsx`, verificar con `bun run --bun tsc --noEmit` o `bun run src/index.tsx --help` que no rompe tipos.
- [x] 1.2 Extender `Select` con breadcrumb, filtro `/` y atajos `1-9`, verificar navegando `mise run channel:pick` y filtrando una lista.

## 2. Listas a dos líneas

- [x] 2.1 Migrar `LocalList`, `RawList`, `RemoteList`, `MetaList/MetaAllList` al formato dos líneas + badge, verificar visualmente en terminal 80 cols y 120 cols.
- [x] 2.2 Añadir paginación/ventana por alto de terminal en `Select`, verificar con lista de 30+ items sin overflow.

## 3. Formularios con límites YT

- [x] 3.1 Añadir `lenLimit` + `validateTitle/Desc/Tags` (100/5000/500) y contadores en `UploadForm` y `MetaAction`, verificar intentando confirmar título de 120 chars (bloquea con mensaje).
- [x] 3.2 Numerar pasos (`2/5`) y resumen recortado en `confirm`, verificar flujo completo subir sin subir de verdad (cancelar en confirmar).

## 4. Progreso y metadata

- [x] 4.1 Parsear `progreso: NN%` a `ProgressBar` en `UploadForm run` y `ProcessForm dry/run`, verificar con un dry-run real de `process.py`.
- [x] 4.2 Colapsar `MetaGenForm` a una pantalla (template + capítulos + txtpath inline), verificar generando un `.toml` de prueba y abriendo nvim.

## 5. Copy de títulos y ayudas

- [x] 5.1 Renombrar etiquetas TUI (`difusa liviana` → `Automáticos del video`, `dry-run` → `Vista previa de cortes`, `pisar` → `Sobrescribir`) y helps de `chapters.py/prefill.py/process.py`, verificar con `grep -rni 'difusa\|pisar\|dry-run' channel/tui/src channel/scripts --include='*.py' --include='*.tsx'` que no queden en texto visible.
- [x] 5.2 Validar títulos contra plantilla `[SERIE] 2–4 palabras | Otro Server` (aviso si el slug es muy largo o trae jerga), verificar generando prefill de un nombre largo.

## 6. Verificación final

- [x] 6.1 Recorrer `mise run channel:pick` completo (subir, meta, prep, remote listar sin mutar) y verificar que Esc/Enter son consistentes y no hay regresión en `scripts/*.py`.
- [x] 6.2 Actualizar `channel/AGENTS.md` (línea TUI) si cambia ayuda de teclas, verificar con `git diff --stat`.
