# Tasks

## 1. Plugin: ventana fail-closed, permiso, ids y status

- [x] 1.1 Extraer `EventWindows` (carga de `windows.yml`, fecha `America/Tijuana`, rango inclusivo, `start <= end`, búsqueda por kit) desde `ProxEventoCommand` y usarlo ahí; verificar con `bash server/plugins-src/mx-event-chest/build.sh` sin warnings y salida idéntica de `proxevento`/`proxevento lista` por consola.
- [x] 1.2 Validar el evento activo contra la ventana en los dos caminos de claim y en `onEnable`: vencido, adelantado o sin entrada borra `active.txt` + loguea; `windows.yml` mal formado rechaza sin borrar; verificar los cinco casos (activo, vencido, adelantado, kit ausente, YAML inválido) con un data folder de prueba y el log del servidor.
- [x] 1.3 Validar kit ids: `^[a-z0-9-]+$` y archivo canónico dentro de `kits/` en `/mxevent set` y al leer `active.txt`; verificar que `../../plugins/evil` se rechaza y que un puntero inválido se trata como sin evento.
- [x] 1.4 Hacer `status` veraz: sin puntero → "sin evento activo"; fuera de ventana → kit + "fuera de ventana"; y en `onEnable` loguear `SEVERE` si el bloque en las coords no es un cofre; verificar por consola los tres estados.
- [ ] 1.5 Política de solape en el plugin: `set` explícito permitido, pero apertura/auto no cambia el activo si hay dos ventanas vigentes y lo loguea; verificar con dos ventanas de prueba solapadas en una copia.
- [x] 1.6 Fusionar las dos claves `permissions:` de `plugin.yml` en una; verificar que un parse YAML muestra los tres permisos y que `mxevent.proxevento` tiene `default: true`.
- [x] 1.7 Compilar y desplegar el plugin, reiniciar survival y verificar el boot log: plugin enabled, cero `failed to enable`, `active=posada-2026`.
- [ ] 1.8 Normalizar argumentos: `/reclamo` con args extra responde uso, `/proxevento <subcomando-desconocido>` responde uso en vez de mostrar el próximo evento, y `/mxevent <subcomando-desconocido>` muestra uso; verificar por consola y como jugador.

## 2. Claims: fail-closed y recuperación

- [x] 2.1 `ClaimStore` distingue "sin archivo" de "archivo ilegible": el ilegible rechaza el claim con mensaje y log, nunca loot duplicado; verificar con un YAML corrupto en un data folder de prueba.
- [ ] 2.2 Verificar la entrega a lo sumo una vez: inventario lleno (sobrantes al piso, 1x consumido), desconexión con cofre abierto (sin segunda copia al reconectar) y restart a media entrega (a lo sumo una copia, recuperable por admin si se perdió).
- [ ] 2.3 Añadir `/mxevent claim <jugador> <kit>` y `/mxevent claim clear <jugador> <kit>` con `mxevent.admin`; verificar que un admin limpia el claim y el jugador puede reclamar 1x, y que un no-admin es rechazado sin cambios.
- [ ] 2.4 Verificar el flujo de fallo: si no se puede persistir el 1x, no se entrega nada y el jugador ve el mensaje de configuración.

## 3. Host: reconciliación, repesca y crontab

- [x] 3.1 Añadir `mx-event.sh reconcile`: con `TZ=America/Tijuana`, si hoy cae en exactamente una ventana abre (`mxevent set` + grant) o cierra (`mxevent clear` + unset) según `active.txt`; con cero o dos o más ventanas no toca nada y loguea. Verificar con un `tmux` stub y un `windows.yml` de prueba en los cuatro casos (abrir, cerrar, cambiar de kit, solape).
- [x] 3.2 Hacer que `open`/`close` no cambien el evento si hay un solape vigente y que `close` revoque el permiso del kit que realmente estaba activo; verificar con el stub de tmux y dos ventanas solapadas.
- [x] 3.3 Añadir la acción `repesca` a `mx-event.sh`: solo manda el mensaje (no toca `active.txt` ni LuckPerms), lee la columna 6 opcional de `calendar.tsv` y usa texto genérico si falta; verificar con `bash -n` y el stub de tmux.
- [x] 3.4 Agregar el mensaje de repesca (columna 6) a los 8 grandes en `server/plugins/mx-events/calendar.tsv`; verificar que cada línea tiene 6 campos y que `cut -f5` del cierre no cambió.
- [x] 3.5 Añadir al crontab 8 líneas de repesca (09:00 del último día) y 1 de reconcile (00:05 diario); verificar con el script de deriva que las fechas coinciden con `end` de `windows.yml` por kit.
- [x] 3.6 Reinstalar el crontab en labserv001 y verificar: 8 líneas de repesca, 1 de reconcile, y las 64 líneas previas completas.

## 4. Aviso de entrada (CustomJoinMessages)

- [x] 4.1 Reescribir las 20 entradas privadas de `server/plugins/CustomJoinMessages/messages/chat.yml` al formato de 2 líneas: `/reclamo`, `/spawn` → plaza, 1x, y pilón solo en grandes; verificar que cada entrada tiene máximo 2 líneas y que las 8 grandes mencionan el pilón.
- [x] 4.2 Verificar que cada kit de `calendar.tsv` tiene exactamente una entrada CJM con su permiso `mxevent.<kit>`, sin claves YAML duplicadas (script de deriva de la tarea 6.4).
- [ ] 4.3 Recargar CJM (`cjm reload`) y probar con un jugador entra/sale en Posada: el aviso se ve en 2 líneas, con acentos y colores correctos; verificar también desde Bedrock si hay cliente.

## 5. Datos: kits y solape

- [x] 5.1 Reducir los 20 YAML de `server/plugins/MxEventChest/kits/` a solo `items:`; verificar con `git diff` que solo se eliminan claves fuera de `items` y que el bloque `items:` quedó byte-idéntico.
- [x] 5.2 Corregir el solape `nino-2027`/`trabajo-2027`: Niño termina el 30 abr en `windows.yml`, se quita su `remind` del 1 may, su cierre pasa al 1 may en el crontab (verificando que corre antes de abrir Trabajo) y la tabla del RUNBOOK se actualiza; verificar con el script de deriva que no quedan ventanas solapadas.
- [ ] 5.3 Confirmar que los 20 kits parsean tras la limpieza (harness de `ItemParser` o `loadBaseItems` en servidor) y que un claim de cofre y uno de `/reclamo` entregan el inventario esperado.
- [x] 5.4 Verificar que ningún archivo del repo sigue leyendo `display`, `actions`, `permission_required` o `one_time` de estos kits (`grep` fuera de `openspec/changes/archive`).

## 6. Documentación y deriva

- [x] 6.1 Reescribir la sección de eventos del RUNBOOK: fuentes de verdad actuales, cofre = kit + pilón, `/reclamo` = kit, repesca, reconciliación, recuperación admin, limitación del aviso de join, procedimiento de `mxevent set` manual + grant de LuckPerms, solape corregido, reinstalación del crontab, rollback y ejemplos SSH con `$LABSERV_PORT`; verificar con `grep -ri playerkits docs/RUNBOOK.md` sin resultados y cada comando revisado contra el script.
- [x] 6.2 Actualizar `docs/PLAYER_ACCESS.md` con el día de repesca, la regla del pilón y el `/spawn` de la plaza; verificar que los textos corresponden al comportamiento desplegado.
- [x] 6.3 Corregir `AGENTS.md` del repo (dice que `/reclamo` es alias y lista PlayerKits2) y cualquier referencia vieja; verificar con `grep -rn "alias\|PlayerKits" AGENTS.md README.md docs`.
- [x] 6.4 Escribir y correr el script de deriva: ids `calendar.tsv` == kits == `windows.yml` == permisos CJM == líneas de crontab (open/close/repesca/reconcile), repesca == claves de `bonus.yml`, sin solapes, ventanas invertidas ni claves duplicadas; verificar que falla a propósito si se quita un kit o se duplica una clave.
- [x] 6.5 Correr `openspec validate harden-mx-event-stack --strict` y revisar que los deltas aplican sin conflictos sobre las specs principales.

## 7. Integración y verificación en vivo

- [x] 7.1 Desplegar todo y reiniciar survival; verificar el boot log (plugin enabled, cero errores) y que Posada sigue activa.
- [ ] 7.2 Con Posada activa: `mxevent status` OK, `/proxevento` responde como jugador no-OP, el aviso de join sale en 2 líneas, `/reclamo` en una cuenta de prueba entrega el kit sin pilón, y el cofre de `3, 47, 0` entrega kit + pilón.
- [ ] 7.3 En una instancia de prueba (creative o data folder clonado): puntero vencido rechaza el claim y se limpia; ventana válida sigue vendiendo; restaurar el estado y verificar que no queda ningún `active.txt` falso.
- [ ] 7.4 En la copia: dos ventanas solapadas no cambian el activo automáticamente; `reconcile` no hace nada y loguea el conflicto.
- [ ] 7.5 En la copia: simular servidor apagado en apertura y en cierre; `reconcile` abre/cierra el evento correcto y ajusta el permiso simulado.
- [ ] 7.6 Correr la derivación final y `openspec validate harden-mx-event-stack --strict`; no debe quedar ningún warning ni tarea de verificación pendiente antes de archivar.

## Workflow follow-up

- Archivar el change cuando la revisión esté aprobada y verificar el resultado archivado.
- El 26 dic 2026 (repesca de Posada), confirmar en vivo que el anuncio sale y que un jugador sin claim puede recuperar su lote.
- Reconfirmar las fechas movibles (Semana Santa) antes de la siguiente ventana anual.
