# Design

## Context

Estado actual: `channel/tui/src/components.tsx` (`Select`, `TextInput`, `Msg`) + `index.tsx` con 10 pantallas. Sin dependencias extra: Ink 8 + React 19 + Bun. Backend `channel/scripts/*.py` emite `progreso:` por stderr. Ver `proposal.md` para motivación.

## Goals / Non-Goals

**Goals:**
- Tema marca sin librerías nuevas (solo Ink `color`/`dimColor`).
- Filtro y validación en cliente TUI, sin cambiar API de YouTube ni scripts salvo parseo.
- Mantener `Esc` volver, `Enter` confirmar, edición externa en nvim.

**Non-Goals:**
- No tabs ni reestructura de navegación (queda para C).
- No preview de thumbnails con imágenes (terminal).
- No tocar Brand/copy/checklists ni credenciales.

## Decisions

- **Tema en `components.tsx`, no en cada pantalla:** nuevo `Header({crumb,title})`, `HelpLine`, `Badge({kind})`, `ProgressBar({pct})`, helper `truncate(w)`. Alternativa: repetir `<Text>` en cada pantalla — descartada por duplicación.
- **Copy visible en glosario único:** `difusa liviana` → `Automáticos del video`; `dry-run` → `Vista previa de cortes`; `pisar/sobreescribe/reemplazar/--force` → `Sobrescribir`; `VLM` nunca visible (fallback dice `sin títulos automáticos, los escribes tú`). Se aplica en `index.tsx` + `argparse help` de `chapters.py`, `prefill.py`, `process.py`. Alternativa: dejar jerga — descartada, el TUI es para operar rápido, no para documentar el motor.
- **Lista a dos líneas:** línea 1 nombre (truncado), línea 2 dim `size · dur · res · fecha`. Alternativa: una línea densa — descartada, ilegible en 80 cols.
- **Filtro local con `/`:** estado `query` en `Select` ampliado (`filterable` flag); filtra por `label.includes`. Sin fuzzy para no añadir deps. Atajos `1-9` mapean a índice visible.
- **Contadores YT como funciones puras:** `lenLimit(s,lim)` + `validateTitle/Desc/Tags` en `index.tsx`; se muestran junto al `TextInput` y bloquean `onSubmit`→avance. Límites: 100/5000/500 (documentado en `upload-defaults.md`).
- **Progreso:** regex `/progreso:\s*(\d+)%/` sobre stderr; `ProgressBar` de 20 celdas `█`/`░`. Sin ETA salvo que el backend la emita (se muestra raw). Alternativa: `ink-spinner` — descartada, dependencia nueva para poco valor.
- **MetaGen en un paso:** un `Select` de template + un `Select` de capítulos en la misma pantalla (sección), `txtpath` como `TextInput` inline cuando se elige `txt`. Mantiene `suspendTerminal(nvim)`.

## Risks / Trade-offs

- [Ancho terminal muy angosto] → Mitigación: `process.stdout.columns ?? 80`, mínimo 60, truncado agresivo.
- [Filtro rompe `onBack` con Esc] → Mitigación: Esc limpia filtro primero, segundo Esc vuelve (estado `query !== ''`).
- [Ink 8 `useInput` numérico choca con `TextInput`] → Mitigación: atajos solo en modo `Select`, no en inputs.
- [Cambio visual rompe tests inexistentes] → Mitigación: sin tests hoy; verificación manual `mise run channel:pick` + screenshots de terminal.

## Migration Plan

- Cambio directo en rama, sin flags. Rollback: `git revert`. Sin deploy remoto (corre local con bun).
