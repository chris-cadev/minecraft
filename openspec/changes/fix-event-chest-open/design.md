# Design

## Context

Ver `proposal.md - Why`. Estado actual (verificado por bytecode de los jars y por los datos del servidor):

- `ChestListener.onInteract` está en `HIGH` con `ignoreCancelled = true`; WorldGuard (`HIGH`, registrado antes) cancela primero y el handler se salta.
- WorldGuard evalúa los bloques-inventario con `testBuild(..., Flags.CHEST_ACCESS)`, o sea `BUILD` + `CHEST_ACCESS`; la región `spawn` (`-4..4, 46..65, -4..4`, prioridad 0) tiene `build: deny`, así que abrir el cofre falla siempre.
- Orden real de handlers del cofre: AuthMe `LOWEST` (cancela si el jugador no está logueado), GravesX `LOW` (solo tumbas), WorldGuard/BetterSort/MxEventChest `HIGH` (orden de carga), BlockProt/ServerWaypoint `HIGHEST`.
- BlockProt: sin lock en `3, 47, 0` (su audit solo tiene `OPENED`, nunca `ACCESS_DENIED` en esa coord). 43 locks de `somerice__` están en otras coords.
- `harden-mx-event-stack` deja pendiente el restart; este change se implementa sobre ese árbol y comparte la ventana de deploy.

## Goals / Non-Goals

**Goals:**

- Que el click derecho en `3, 47, 0` abra siempre la vista per-player, con o sin protección, con o sin item en mano.
- Que nunca se abra el cofre vanilla compartido ni el deny-message se confunda con el claim.
- Diagnóstico claro si algo vuelve a cancelar.
- Aislamiento concurrente y una sola apertura por jugador.

**Non-Goals:**

- Permitir romper/colocar el cofre ni abrir la plaza a construir.
- Rediseñar claims, kits, repesca o avisos.
- Cambiar protecciones fuera del bloque del cofre.

## Decisions

### D1: Escuchar en `LOW` con `ignoreCancelled = true`

Antes de WorldGuard (`HIGH`) y BlockProt (`HIGHEST`), después de AuthMe (`LOWEST`), para que el gate de login se conserve y el cofre gane a las protecciones. El handler cancela el evento y abre el inventario virtual. Alternativas rechazadas: `LOWEST` sin `ignoreCancelled` (se saltaría el login de AuthMe) y `HIGH`/`HIGHEST` con `ignoreCancelled = false` (empate o tarde con WorldGuard/BlockProt).

Por qué es seguro: abrir no muta el bloque ni su inventario; romper, hopper, explosiones y pistones siguen protegidos por los listeners existentes y por la región.

### D2: Nunca tocar el inventario real

El único camino es `p.openInventory(view)` con un `ClaimHolder` propio; no se llama jamás al inventario del bloque. Se verifica por revisión de código y comparando el contenido del cofre antes/después de N aperturas.

### D3: Diagnóstico en `MONITOR`

Un segundo handler en `EventPriority.MONITOR` (`ignoreCancelled = false`) loguea `WARNING` con jugador, mundo, coords, item en mano y sneak cuando la interacción del cofre llega ya cancelada por otro plugin. Para no auto-reportarnos, el handler de `LOW` marca al jugador en un conjunto de "cancelado por nosotros" que el `MONITOR` consume en el mismo dispatch. Una vez por intento, nunca por tick.

### D4: Región `event-chest` (causa raíz)

Región cuboide de 1 bloque en `3, 47, 0`, prioridad 300 (por encima de `spawn`):

```yaml
flags: {build: allow, block-break: deny, block-place: deny, chest-access: allow,
    interact: allow, use: allow, tnt: deny, creeper-explosion: deny,
    other-explosion: deny}
```

`build: allow` hace pasar `testBuild` de WorldGuard al abrir; `block-break`/`block-place` en deny mantienen la plaza blindada (WorldGuard combina `BUILD` con esos flags por evento). Se aplica editando `plugins/WorldGuard/worlds/world/regions.yml` **con el servidor detenido** (WorldGuard lo reescribe al guardar) y verificando con `rg info` tras arrancar. Alternativa rechazada: `build: allow` en toda la región `spawn` (abre el paraguas de build de la plaza completa).

El lock de BlockProt en el cofre ya se verificó: no existe (sin `ACCESS_DENIED` en esa coord). Si aparece en el futuro, se destraba con el comando de BlockProt y queda documentado.

### D5: Guarda de doble apertura, sin auto-cierre

Si el jugador ya tiene una vista abierta (`pending`), el segundo click se ignora: no se crea otra vista. Rechazada la opción de cerrar la vista previa, porque `InventoryCloseEvent` consume el 1x y entregaría el lote dos veces. La GUI impide clicar el cofre con una vista abierta, así que la guarda es defensa ante desconexión/reconexión.

### D6: Cierre después de la ventana

Si la ventana termina mientras la vista está abierta, la entrega se completa al cerrar: el jugador ya vio el loot y el flag se marca igual. Evita pérdida por borde de medianoche.

## Risks / Trade-offs

- [Se ignoran cancelaciones de otros plugins para ese bloque] → solo se abre un inventario virtual en coords exactas; no hay mutación. Romper/colocar siguen denegados por región y listeners.
- [AuthMe cancela a jugadores sin login] → `ignoreCancelled = true` en `LOW` hace que el cofre siga cerrado para ellos; el `MONITOR` lo loguea para diagnóstico.
- [La región `event-chest` se pierde si WorldGuard reescribe regions.yml] → documentado en RUNBOOK; el plugin la cubre igual con su prioridad (defensa en profundidad).
- [Doble apertura del mismo jugador] → guarda `pending` sin auto-cierre (D5).
- [Un click con bloque en mano ya no manda deny-message pero WorldGuard igual puede mostrar algo] → con la región corregida `testBuild` pasa; verificado en vivo.

## Migration Plan

1. Verificar locks de BlockProt en `3, 47, 0` (hecho: ninguno) y región actual.
2. Implementar D1–D5, compilar (`build.sh`, sin warnings) y `mise run deploy`.
3. `mise run stop` → editar `regions.yml` (región `event-chest`) → `mise run start`.
4. Verificar: boot log limpio, `rg info event-chest`, `mxevent status`, y las pruebas en vivo de los tasks (Java, Bedrock, dos cuentas).
5. Rollback: `git revert` del change, redeploy, stop, quitar la región, start. No hay cambios de mundo.

## Open Questions

None.
