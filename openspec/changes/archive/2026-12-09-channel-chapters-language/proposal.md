# Proposal: channel-chapters-language

## Why

La corrida real tituló en inglés (`Game Menu`, `Fishing rod in hand`) con el mismo prompt que antes daba español: el idioma quedó a la suerte del run. El idioma debe ser una decisión explícita y configurable, no un accidente del modelo. Por ahora: español.

## What Changes

- Nueva variable `CHAPTERS_LANG` (default `es`): perfiles de idioma cerrados (`es` = español mexicano Tijuana casual, sin inglés; `en` = English). Valor no soportado → fallback a `es` con aviso en stderr.
- Ambas fases del VLM (describir + titular) usan el perfil: instrucciones, tope de palabras y regla anti-mezcla en ese idioma.
- La traza anota `lang` usado en `run.json` y `vlm-request.json`.
- Documentado en `.env.example` junto al resto de `CHAPTERS_*`.

## Capabilities

### New Capabilities

- `channel-chapters`: define completa la capacidad (consolida los deltas sin archivar previos más el requisito de idioma). Al archivar crea `specs/channel-chapters/spec.md`; los changes anteriores quedan como historial sin archivar.

### Modified Capabilities

(none — la capacidad aún no existe en `openspec/specs/`; este change la crea completa)

## Impact

- `channel/scripts/chapters.py`: perfil de idioma para p1/p2 (sin flags CLI nuevos; env var, coherente con `CHAPTERS_VLM_URL`/`MODEL`/`MIN_GAP`).
- `.env.example`: línea `CHAPTERS_LANG` documentada (sin valor activo por defecto = `es` implícito).
- Sin cambios en detección, autobalance, traza (solo suma `lang`), TUI, templates ni `.toml`.
