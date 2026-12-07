# Proposal: channel-chapters-first-person

## Why

Los títulos actuales salen descriptivos pero sin voz: infinitivos sueltos (`Revisar cofres`), sustantivos (`Vista del paisaje con vacas`) o calcos del inglés. Los capítulos manuales del canal hablan en primera persona del presente (`Reviso los cofres`, `Cruzo las plataformas`, `Las encierro`) y esa voz es la que hay que sistematizar: legible, certera sobre la acción del video, sin clickbait. Es también la forma que mejor matchea búsquedas en español (`cómo llevar vacas en bote` → `Llevo las vacas en bote`).

## What Changes

- Prompt de titulado (fase 2) reescrito: primera persona del presente como persona gramatical fija, verbo de acción al inicio, describe lo que *el jugador* hace en ese momento, sin gancho clickbait y sin paréntesis de promesa.
- La fase 1 (descripción) no cambia de idioma ni formato; solo alimenta a la fase 2.
- Criterio de aceptación: re-titulado de Capturando Vacas produce títulos en primera persona, legibles y certeros contra los beats manuales; 0 imperativos dirigidos al espectador, 0 infinitivos sueltos como título final.
- Sin cambios en detección, autobalance, idioma (sigue `CHAPTERS_LANG`), traza, TUI, templates ni `.toml`.

## Capabilities

### New Capabilities

- `channel-chapters`: define completa la capacidad (consolida los deltas sin archivar previos más el requisito de voz en primera persona). Al archivar crea `specs/channel-chapters/spec.md`; los changes anteriores quedan como historial sin archivar.

### Modified Capabilities

(none — la capacidad aún no existe en `openspec/specs/`; este change la crea completa)

## Impact

- `channel/scripts/chapters.py`: solo el texto del prompt p2 (+ exemples bueno/malo del propio canal si ayudan; prohibido si el modelo los copia literales — verificado en `improve-channel-chapters-quality`).
- Requiere re-titulado (`--retitle`) sobre la detección existente de Capturando Vacas para validar.
- Sin cambios de CLI, flags, env vars, TUI ni specs de otros capabilities.
