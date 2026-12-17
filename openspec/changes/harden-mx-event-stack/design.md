# Design

## Context

Ver `proposal.md - Why`. Estado actual relevante:

- `MxEventChest` confía en `active.txt` sin mirar `windows.yml`; `ProxEventoCommand` es el único que parsea fechas, con código privado.
- `/reclamo` y el cofre comparten `ClaimStore`, pero solo el cofre añade `bonus.yml` (el pilón). Esa regla no cambia.
- `plugin.yml` tiene dos claves `permissions:`; SnakeYAML conserva la última, así que `mxevent.proxevento` no queda definido.
- La ventana ya incluye el día de repesca (p. ej. Posada 16–26) y el cron cierra al día siguiente, pero no hay anuncio de repesca ni acción en `mx-event.sh`.
- Los kits vienen del formato PlayerKits2; `ItemParser` solo lee la sección `items:`.
- `nino-2027` y `trabajo-2027` se solapan el 1 may 2027 y `active.txt` es un solo puntero.
- El aviso de join son 20 entradas de `CustomJoinMessages` de 2 líneas, gated por `mxevent.<kit>`.

## Goals / Non-Goals

**Goals:**

- Que un `active.txt` vencido, inválido o solapado no pueda vender loot ni cambiar de evento en silencio.
- Que `/proxevento` funcione para cualquier jugador y que `status` diga la verdad.
- Que la repesca D+1 sea explícita y anunciada sin duplicar cofres.
- Que el aviso de entrada sea corto y accionable.
- Que datos y docs describan el stack real y no se desincronicen.

**Non-Goals:**

- Cambiar la regla del pilón, las coordenadas del cofre o el modelo de un evento activo.
- Reemplazar el crontab del host por un scheduler dentro del plugin.
- Hacer el aviso de join claim-aware (CJM no lo soporta; decisión del usuario).

## Decisions

### D1: Un solo parser de ventanas compartido

Extraer de `ProxEventoCommand` un helper `EventWindows` (carga de `windows.yml`, `LocalDate` en `America/Tijuana`, búsqueda por kit, validación de rango inclusivo y `start <= end`). Lo usan `/proxevento`, el camino de claim y `/mxevent status`. Alternativa rechazada: duplicar el parseo en `MxEventChest`; dos copias de la misma regla de fechas se desincronizan.

### D2: Fail-closed solo cuando la ventana es concluyente

En la lectura del evento activo:

- Kit sin entrada en `windows.yml`, `hoy > end` o `hoy < start`: rechazar claim con mensaje de evento terminado, borrar `active.txt` y loguear `WARNING` con kit y fecha.
- `windows.yml` ausente o mal formado: rechazar claim con `misconfigured`, **no** borrar `active.txt` (un admin que arregle el archivo recupera el evento sin reabrirlo).
- En `onEnable` se aplica la misma validación para no arrancar con un puntero vencido.

Alternativa rechazada: solo avisar en el log. El requisito es no vender fuera de ventana; avisar deja el cofre vendiendo.

### D3: Repesca = último día de la ventana, mismo cofre

No se crea un segundo cofre: el cofre per-player ya atiende el último día y `/reclamo` también. Se añade la acción `mx-event.sh repesca <kit>` que solo manda el mensaje (no toca permisos ni `active.txt`), una línea de crontab a las 09:00 del último día por cada grande, y una columna opcional 6 en `calendar.tsv` (`mensaje-repesca`). Si la columna falta, el script compone un texto genérico con la etiqueta del evento. Las líneas existentes usan `cut -f5`, así que una columna extra no las rompe.

Alternativa rechazada: derivar la repesca de `bonus.yml` dentro de un cron diario único; funciona, pero cambia el estilo explícito del crontab actual y hace más difícil auditar fechas.

### D4: Limpiar los kits, no reinterpretarlos

En los 20 YAML se deja solo `items:` (se eliminan `permission_required`, `one_time`, `cooldown`, `display`, `actions`). `ItemParser.parseKitItems` ignora el resto del archivo, así que el loot es idéntico por construcción; se verifica con `git diff` de que el bloque `items:` no cambió y un claim de humo en el servidor. Con esto desaparece también el lore mezclado de `puebla-2027`.

### D5: `plugin.yml` con un solo bloque `permissions:`

Un bloque con `mxevent.proxevento` (`default: true`), `mxevent.reclamo` (`default: true`) y `mxevent.admin` (`default: op`). Se valida parseando el YAML y con un jugador no-OP ejecutando `/proxevento`.

### D6: Documentación alineada al stack real

RUNBOOK: quitar fila `PLAYERKITS_VERSION`, kits de PlayerKits2 y alias `reclamo`; documentar cofre = kit + pilón, `/reclamo` = kit, repesca, reconciliación, reinstalación del crontab y rollback. Los ejemplos SSH usan `$LABSERV_PORT`, no un puerto fijo. Verificación: `grep -ri playerkits docs server/commands.yml` sin resultados.

### D7: Aviso de join corto, accionable y estático

Cada entrada privada de `CustomJoinMessages` queda en dos líneas máximo:

```
&6<Evento> &f1x: &e/reclamo &fdonde estés, o &e/spawn &f-> plaza.
&7Cofre de la plaza: pilón extra. Solo 1 vez por jugador.
```

Para chicas la segunda línea dice `&7Cofre de la plaza. Solo 1 vez por jugador.` No se intenta filtrar por claim state: CJM no lo sabe y el usuario eligió no mover el aviso al plugin. La limitación queda documentada en el RUNBOOK y en este diseño; la spec mantiene el ideal de avisar a quien no ha reclamado.

### D8: Reconciliación en el host, no en el plugin

`mx-event.sh reconcile` corre diario a las 00:05 (y se puede correr a mano) en labserv001, donde ya tiene acceso a `windows.yml`, `active.txt` y tmux. Lee la ventana de hoy con `awk` sobre el YAML simple (comparación lexicográfica `YYYY-MM-DD`), con `TZ=America/Tijuana` explícito:

- primero, si `active.txt` apunta a un kit vencido, adelantado o inexistente: `mxevent clear` + `lp ... unset mxevent.<kit>` (aplica incluso si hoy hay cero o varias ventanas);
- después, si hoy cae en exactamente una ventana y el activo no coincide: revoca el permiso del kit anterior si lo había, `mxevent set <kit>` + `lp ... set mxevent.<kit> true`;
- si hoy no cae en ninguna ventana o cae en dos o más: no abre nada (dos o más se loguea como conflicto).

El plugin sigue validando en el claim (D2) como defensa en profundidad. Alternativa rechazada: reconciliar dentro del plugin; no puede revocar el permiso de LuckPerms sin acoplarse a su API.

### D9: Solape de ventanas: corregir datos y no auto-cambiar

Hoy `nino-2027` (29 abr–1 may) y `trabajo-2027` (1 may) se solapan. Se corrige el dato: `nino-2027` termina el 30 abr (Día del Niño) y su cierre pasa al 1 may antes de la apertura de Trabajo. Además, `open`/`reconcile` se niegan a **abrir** un evento si hay más de una ventana vigente, y lo loguean; cerrar un puntero vencido sigue permitido. Alternativa rechazada: soportar dos eventos activos a la vez; el modelo de cofre y de claims es de un evento activo.

### D10: Kit id como identificador cerrado

`mxevent set` y la lectura de `active.txt` exigen `^[a-z0-9-]+$` y verifican que el archivo resuelto quede dentro de `kits/` (`getCanonicalFile`). Un `active.txt` inválido se trata como sin evento y se limpia. Alternativa rechazada: confiar en que solo la consola escribe el archivo; un admin puede equivocarse.

### D11: Claims fail-closed y recuperables

`ClaimStore` distingue "sin archivo" de "archivo ilegible": el primero es un claim limpio, el segundo rechaza el claim con mensaje y log (nunca loot duplicado). La entrega marca el 1x antes de dar items (sin duplicación a cambio de posible pérdida si el proceso muere); para ese caso se añade `/mxevent claim <jugador> <kit>` (inspeccionar) y `/mxevent claim clear <jugador> <kit>` (borrar), restringido a `mxevent.admin`.

### D12: Status veraz y cofre verificado

`/mxevent status` imprime "sin evento activo" cuando no hay puntero, y "activo (fuera de ventana)" cuando no cuadra. En `onEnable`, si el bloque en las coords configuradas no es un cofre, se loguea `SEVERE` con las coords; `/reclamo` sigue funcionando (no depende del bloque físico). Se normalizan los argumentos: `/reclamo` con args extra, `/proxevento <subcomando desconocido>` y `/mxevent <subcomando desconocido>` responden uso en vez de adivinar.

### D13: Deriva de datos con una verificación única

Un script de verificación (tarea, no runtime) compara: ids de `calendar.tsv` == kits == entradas de `windows.yml` == permisos de CJM == líneas de crontab (open/close/repesca/reconcile), repesca == claves de `bonus.yml`, y detecta ventanas solapadas o invertidas (`start > end`) y claves duplicadas. Se corre antes de desplegar y en la revisión del cambio.

## Risks / Trade-offs

- [Un `windows.yml` equivocado cierra un evento bueno al borrar `active.txt`] → el parseo inválido nunca borra; solo se borra con fecha válida y fuera de rango; se prueba con ventana activa, vencida y puntero vacío.
- [Deriva crontab ↔ `windows.yml` ↔ RUNBOOK ↔ CJM] → D13 la detecta antes de desplegar.
- [Quitar `display`/`actions` pierde texto de GUI si algo más los lee] → búsqueda en el repo confirma que solo `MxEventChest` consume esos kits; `ItemParser` no los lee.
- [Una columna nueva en `calendar.tsv` rompe líneas con tab faltante] → el script acepta `NF < 6` y usa el texto genérico.
- [El anuncio de repesca depende del cron del host] → el puntero lo cubre la reconciliación; el anuncio sigue siendo una línea de cron documentada.
- [La reconciliación reabre un evento pausado a propósito] → cada cambio se loguea; pausar exige detener el cron o editar la ventana, y queda documentado.
- [El aviso de join se repite a quien ya reclamó] → aceptado y documentado; CJM no conoce el claim state.
- [El 1x se marca antes de entregar y un crash puede perder el loot] → el comando de recuperación admin lo re-emite sin duplicar.
- [Cambiar la ventana de Niño al 30 abr sorprende] → es la fecha real del Día del Niño y queda en la tabla del RUNBOOK.

## Migration Plan

1. Backup de `active.txt` y `claims/` (Backuper ya los incluye) y del crontab instalado (`crontab -l`).
2. Correr la verificación de deriva (D13) y resolver cualquier desajuste antes de desplegar.
3. `mise run deploy` (jar + kits + `windows.yml` + `calendar.tsv` + `chat.yml` + scripts) y `mise run restart`.
4. Reinstalar el crontab con el procedimiento del RUNBOOK y correr `mx-event.sh reconcile` una vez.
5. Verificar con Posada activa: `mxevent status`, `/proxevento` como no-OP, aviso de join en 2 líneas, `/reclamo` en cuenta de prueba, y simulacro de puntero vencido en una copia.
6. Rollback: `git revert` del change, redeploy + restart, y reinstalar el crontab previo. No hay cambios de mundo, así que no hace falta restaurar el mundo.

## Open Questions

None.
