# Proposal

## Why

El holo personal del tributo aparece 4 bloques enfrente del viewer, pero si hay bloques en medio (pared, techo, cueva a medias) el texto queda tapado y el viewer no ve nada. El anuncio pierde su funcion: el jugador sabe que alguien murio (chat) pero no ve el homenaje.

## What Changes

- Nuevo comportamiento de posicion del holo personal en `mx-tributes`:
  - Antes de crear el holo, raycast desde los ojos del viewer en su direccion de mirada hasta `holo-distance` (default 4).
  - Si el rayo pega en bloque, el holo se coloca en el aire libre justo enfrente de la cara bloqueada (aferrado al bloque, no adentro).
  - Si no hay bloqueo, se queda en los 4 bloques como hoy.
  - `holo-distance` pasa a ser distancia MAXIMA, no exacta (decision del owner en prueba en vivo).
- Sin cambios a chat, canon, cola, filtro superficie/End, ni permisos.
- Sin dependencia nueva: raycast con Bukkit puro (`rayTraceBlocks`), sin NMS ni paquetes.
- Alternativa evaluada y descartada: x-ray real (`see_through` en text displays) — DH 2.10.2 no la expone en su API y hacerlo con entidades propias pierde la visibilidad per-jugador que DH ya resuelve (requeriria paquetes por jugador + NMS por version, fragil en Paper 26.3).

## Capabilities

### New Capabilities
- `tribute-holo`: posicion y visibilidad del holograma personal del tributo (raycast anti-bloqueo, distancia maxima, estatico 12s).

### Modified Capabilities
- Ninguna (los specs principales aun no tienen `tributes-sky`; este change no toca whitelist, www ni GravesX).

## Impact

- Afecta: `server/plugins-src/mx-tributes/` (posicion del holo en `TributeListener.frontOf` + test plano del raycast si se aisla en logica pura), `server/plugins-src/mx-tributes/config.yml` (aclarar `holo-distance` como maximo), artefactos del change `add-tributes-sky-hologram` (requisito de posicion personal: agregar anti-bloqueo).
- Riesgos: raycast cada muerte es barato (un solo rayo por viewer, solo en `PlayerDeathEvent`); el holo puede quedar a <1 bloque de la cara en pasillos (aceptado: visible > tapado).
- Relación: sigue a `add-tributes-sky-hologram` (en progreso, 8/13). Este change se aplica despues; no bloquea el smoke pendiente de aquel.
