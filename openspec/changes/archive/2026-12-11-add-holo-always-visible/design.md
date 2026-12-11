# Design: add-holo-always-visible

## Context

Ver proposal.md (Why). Estado actual: `TributeListener.frontOf()` coloca el holo personal a `holo-distance` (4) enfrente de los ojos +0.5Y, sin revisar bloqueos; si hay pared en medio, el texto queda adentro del bloque y el viewer no ve nada. DH 2.10.2 no expone `see_through` en su API (verificado por `javap`: `HologramLine` solo tiene offsets/contenido, `EnumFlag` solo disable-*). Restriccion: sin NMS ni paquetes (fragil entre builds de Paper); todo con Bukkit puro.

## Goals / Non-Goals

Goals: holo siempre en aire visible (raycast + reubica al aire libre), `holo-distance` como maximo, estatico 12s igual que hoy, sin dependencias nuevas.
Non-Goals: no x-ray real (ver a traves de paredes); no tocar chat/canon/cola/filtro/permisos; no seguir al jugador (sigue estatico por decision en vivo).

## Decisions

1. **Raycast Bukkit en `frontOf()`, reubica al aire libre (no x-ray).**
   `player.rayTraceBlocks(distance)` desde los ojos en direccion de mirada; si hay `hitBlock`, colocar en `hitPosicion - dir*0.6` (delante de la cara) con +0.5Y. Si no hay hit, 4 bloques como hoy. Por que: Bukkit puro, un rayo por viewer solo en `PlayerDeathEvent` (costo despreciable), respeta oclusion salvo el propio holo. Alternativa descartada: `see_through` en text displays — DH no lo expone y hacerlo con entidades propias pierde la visibilidad per-jugador de DH (requeriria spawn de paquetes por jugador + NMS del build, fragil).
2. **`holo-distance` como maximo, no exacto.**
   El config ya existe; solo cambia su semantica + comentario. Sin migracion de config (el valor 4 sigue valido).
3. **Posicion calculada una vez (estatico), no follow.**
   El anti-bloqueo corre al crear el holo; despues queda fijo 12s igual que hoy. Sin repeating-tasks nuevos.

## Risks / Trade-offs

- [Pasillo de 1 bloque: el holo queda a <1 bloque de la cara, tapa mas vista 12s] → aceptado por owner (visible > tapado); `holo-distance` tunable si molesta.
- [Techo bajo + mirada arriba: el rayo puede pegar en techo y el holo quedar sobre la cabeza] → aceptado; sigue visible, que es el objetivo.
- [DH mueve el holo al `moveHologram`? No se usa] → sin riesgo: no hay follow desde el change anterior.

## Migration Plan

1. Implementar + test plano del calculo si se aisla en logica pura.
2. `mise run deploy` (rebuild por hash) + `rm plugins/MxTributes/config.yml` + restart SOLO si cambia el default (no cambia: sigue 4) → deploy normal basta; el comentario del config se actualiza en repo.
3. Verificar en vivo con pared a 2 bloques: holo flotando delante, no adentro.
4. Rollback: revert del change + deploy + restart; sin migracion de datos.

## Open Questions

- Ninguna que bloquee: el comportamiento con pasillos/techos se valida en vivo y `holo-distance` lo compensa.
