# Proposal: channel-chapters-anti-saturation

## Why

La corrida real de Capturando Vacas mostró que la difusa se satura: el 29% de las muestras pega el techo 0.75 (valor de una sola regla) y en esas zonas todos los candidatos empatan. El desempate cae a orden de llegada + gap mínimo exacto, así que las fronteras salen a múltiplos de 30s por aritmética, no por picos de señal. Hay que devolverle la discriminación al sistema sin agregar dependencias ni pasadas.

## What Changes

- Normalización visual relativa al video (percentil, no `/40` fijo): "alto" vuelve a significar los cambios más grandes *de ese video*.
- Desempate por magnitud cruda de cambio en vez de orden de llegada.
- La selección final auditable: la traza existente (`scores.json`) muestra la serie ya normalizada.
- Sin cambios de CLI, flags, templates, TUI ni flujo `.toml`.

## Capabilities

### New Capabilities

- `channel-chapters`: define completa la capacidad (consolida los deltas sin archivar previos más el requisito anti-saturación). Al archivar crea `specs/channel-chapters/spec.md`; los changes anteriores quedan como historial sin archivar.

### Modified Capabilities

(none — la capacidad aún no existe en `openspec/specs/`; este change la crea completa)

## Impact

- `channel/scripts/chapters.py`: normalización por percentil + desempate por magnitud (mismo archivo, sin flags nuevos).
- Validación: re-correr Capturando Vacas y comparar — los empates al techo deben bajar y los picos (p. ej. el de 88s antes suprimido) deben competir de verdad.
- Sin cambios en prefill, TUI, templates ni `.env`.
