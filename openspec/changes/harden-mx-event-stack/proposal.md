# Proposal

## Why

El stack de eventos MX ya está vivo (hoy abrió `posada-2026`), pero quedaron cabos sueltos de la migración a `MxEventChest`: `/proxevento` es efectivamente solo-OP por una clave `permissions:` duplicada en `plugin.yml`, un cierre de cron perdido deja el cofre vendiendo loot indefinidamente, la repesca D+1 existe solo como "último día" implícito sin anuncio propio, y el RUNBOOK todavía describe PlayerKits2/`commands.yml` como fuentes de verdad. Los 20 kits además cargan claves muertas del plugin retirado. Nada de esto rompe la Posada de hoy, pero cada evento del año depende de que el cron dispare y de que nadie lea la doc vieja.

La regla del pilón se queda como está y se documenta explícita: en el cofre del spawn se recibe el kit **más** el pilón; por `/reclamo` se recibe solo el kit.

## What Changes

- `plugin.yml` de `mx-event-chest`: fusionar los dos bloques `permissions:` en uno. `mxevent.proxevento` queda definido con `default: true`, así cualquier jugador puede usar `/proxevento` (hoy YAML se queda con el último bloque y el permiso se resuelve OP-only).
- Validación contra calendario en el plugin: al reclamar (y al habilitar), si `active.txt` apunta a un kit cuya ventana en `windows.yml` no cubre hoy (`America/Tijuana`), el claim se rechaza con mensaje claro, se registra el desajuste y el puntero se limpia. `/mxevent status` reporta el desajuste en vez de decir "activo" a ciegas.
- Repesca D+1 explícita: nueva acción `mx-event.sh repesca <kit>`, líneas de crontab para los grandes en el día D+1, y mensaje dedicado (columna opcional nueva en `calendar.tsv`, con texto genérico de respaldo). El cofre per-player existente sigue siendo el punto de repesca: no se duplica cofre.
- Limpieza de datos: los 20 YAML de `server/plugins/MxEventChest/kits/` se reducen a `items:`; se quitan claves que solo entiende PlayerKits2 (`permission_required`, `one_time`, `cooldown`, `display`, `actions`). El loot no cambia (el parser solo lee `items:`).
- Aviso de entrada: reescribir los 20 mensajes privados de `CustomJoinMessages` a un formato corto y accionable (máximo 2 líneas: `/reclamo`, plaza como destino, `/spawn` como llegar, regla 1x y pilón solo en grandes). Se conserva la infraestructura actual; no se vuelve claim-aware.
- Endurecer bordes: validar kit ids (`[a-z0-9-]+`, sin path traversal) al fijar y al leer; no cambiar de evento si dos ventanas se solapan (hoy `nino-2027` y `trabajo-2027` chocan el 1 may 2027); `mxevent status` veraz (sin evento, en ventana, fuera de ventana); estado de claims fail-closed ante archivo corrupto; entrega de sobrantes a lo sumo una vez y recuperable por admin; reconciliación en el host que repara puntero y grant si el cron se pierde una transición.
- Corregir el lore mezclado de `display.cooldown` de `puebla-2027` (desaparece al limpiar `display`, se verifica que el loot visible siga correcto).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `mx-event-chest`: "Fixed claim chest" falla cerrado cuando el puntero activo está vencido o fuera de calendario; "Next-event query" queda explícitamente disponible para cualquier jugador, no solo operadores; se añaden requisitos de selección segura de kit, solape de ventanas sin cambio silencioso, status veraz, estado de claims fail-closed, entrega de sobrantes a lo sumo una vez con recuperación admin, y reconciliación tras una transición perdida.
- `spawn-event-loot`: "D-plus-one repesca" se aclara como el último día de la ventana atendido por el mismo cofre per-player, con anuncio propio el día D+1; "Join and periodic reminders only in window" fija el formato corto y accionable del aviso de entrada.

## Impact

- Código: `server/plugins-src/mx-event-chest/plugin.yml`, `src/.../MxEventChest.java`, `MxEventCommand.java`, `ProxEventoCommand.java` (lectura compartida de ventanas), `ClaimStore.java`, `ChestListener.java`, nuevo `EventWindows.java`, `build.sh` si cambia el hash.
- Datos: `server/plugins/MxEventChest/kits/*.yml` (20), `server/plugins/MxEventChest/windows.yml` (ventana de Niño al 30 abr), `server/plugins/mx-events/calendar.tsv` (columna de repesca), `server/plugins/CustomJoinMessages/messages/chat.yml` (20 avisos).
- Operación: `server/scripts/mx-event.sh`, `server/scripts/mx-event.crontab`, script de verificación de deriva, reinstalación del crontab en labserv001, `docs/RUNBOOK.md`, `docs/PLAYER_ACCESS.md`, `AGENTS.md`.
- Riesgo: limpiar los kits debe dejar el loot idéntico; se verifica parseando los 20 kits antes/después y comparando el inventario resultante. Reconciliación mal hecha podría cerrar un evento bueno: se prueba con ventana activa, vencida y puntero vacío.
- Sin cambios: cofre en `3, 47, 0`, regla del pilón, BlueMap, www.
