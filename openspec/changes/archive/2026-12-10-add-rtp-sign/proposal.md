# Proposal

## Why

Los jugadores del spawn no descubren `/rtp` porque hay que escribir el comando en chat. Un cartel clicable en el spawn reduce fricción y aumenta el uso del teleport aleatorio de SimpleTP.

## What Changes

- Colocar 2 carteles vanilla en el spawn (opción B): 1 decorativo con invitación a la aventura + 1 clicable que ejecuta `/rtp` al hacer click (sin instalar plugins nuevos).
- Definir textos finales en español: cartel superior narrativo + cartel inferior con `click_event run_command` + `hover_event`.
- Asegurar permiso `simpletp.rtp` para jugadores por defecto y cooldown SimpleTP (~30s) para evitar spam de búsquedas.
- Proteger el cartel con región WorldGuard / BlockProt para que no lo rompan ni lo editen.

## Capabilities

### New Capabilities

- `rtp-sign`: pareja de carteles en el spawn (narrativo + clicable) que ejecuta el RTP de SimpleTP para el jugador que hace click.

### Modified Capabilities

Ninguna.

## Impact

- Sin jars nuevos; solo comandos `data modify` / `setblock` ejecutados in-game por OP.
- Afecta spawn (2 bloques cartel apilados) + permisos LuckPerms + región WorldGuard existente.
- Sin cambios en web, whitelist ni backups.
