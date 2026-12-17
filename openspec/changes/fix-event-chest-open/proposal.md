# Proposal

## Why

Al hacer click derecho en el cofre de la plaza, con o sin item en la mano, no se abre la vista de loot per-player: WorldGuard cancela la interacción y manda el `deny-message` de la plaza. Causa raíz confirmada por bytecode: al usar un bloque-inventario, WorldGuard evalúa `BUILD` + `CHEST_ACCESS` juntos (`RegionQuery.testBuild`), y la región `spawn` tiene `build: deny`, así que el uso del cofre falla aunque `chest-access` esté en allow. Como `MxEventChest` escucha `PlayerInteractEvent` en `HIGH` con `ignoreCancelled = true` y WorldGuard se registra antes en la misma prioridad, el handler nunca corre. El jugador se queda sin poder reclamar su loot.

## What Changes

- **Capa región (causa raíz)**: región WorldGuard `event-chest` de 1 bloque en `3, 47, 0` con prioridad 300: `build: allow`, `chest-access: allow`, `interact: allow`, `use: allow` (abrir el cofre) y `block-break: deny`, `block-place: deny`, `tnt: deny`, explosiones deny (la plaza sigue protegida). Se aplica en labserv001 al reiniciar y se documenta en el RUNBOOK.
- **Capa plugin (defensa en profundidad)**: listener del cofre pasa a `EventPriority.LOW` con `ignoreCancelled = true` — corre antes de WorldGuard (`HIGH`) y BlockProt (`HIGHEST`) pero después de AuthMe (`LOWEST`), así el gate de login se conserva. Se cancela el evento y se abre el inventario virtual per-player; nunca el vanilla compartido.
- Diagnóstico: listener `MONITOR` que loguea (jugador, coords, item en mano, sneak) cada interacción del cofre que llega cancelada por otro plugin.
- Guarda de doble apertura: si el jugador ya tiene una vista abierta, el segundo click no crea otra vista ni consume el 1x dos veces.
- Pruebas en vivo: click normal, con bloque en mano, agachado, Java y Bedrock, dos cuentas concurrentes; regresión de 1x y protecciones.
- Docs: RUNBOOK (causa raíz, región, troubleshooting del deny-message y del lock) y PLAYER_ACCESS.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `mx-event-chest`: se añaden requisitos para que la interacción del cofre gane a cualquier protección y nunca abra el inventario vanilla compartido, y para el aislamiento concurrente entre jugadores.

## Impact

- Código: `server/plugins-src/mx-event-chest/src/mx/cadev/eventchest/ChestListener.java` (prioridad, guarda de doble apertura, listener de diagnóstico).
- Config remota: `plugins/WorldGuard/worlds/world/regions.yml` en labserv001 (región `event-chest`; archivo generado por WorldGuard, se edita con el servidor detenido).
- Docs: `docs/RUNBOOK.md`, `docs/PLAYER_ACCESS.md`.
- Depende de `harden-mx-event-stack` (mismo plugin, mismo restart): ambos se despliegan en la misma ventana.
- Riesgo: ignorar cancelaciones en ese bloque. Se mitiga porque solo se abre un inventario virtual en coords exactas y romper/colocar el bloque sigue denegado por la región y por los listeners del plugin.
