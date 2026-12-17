# Tasks

## 1. Diagnóstico y reproducción

- [x] 1.1 Reproducir en survival con una cuenta de prueba: click derecho al cofre `3, 47, 0` con y sin bloque en mano, agachado y de pie; registrar si se abre el inventario vanilla, si no pasa nada y el mensaje exacto del chat. (Evidencia: capturas del usuario 2026-12-16 con y sin item — misma falla, mismo deny-message de WorldGuard.)
- [x] 1.2 Revisar la región `spawn` de WorldGuard (`build: deny`, sin `chest-access`/`interact`/`use`) y los locks de BlockProt sobre `3, 47, 0` (ninguno: audit sin `ACCESS_DENIED` en esa coord); causa raíz confirmada por bytecode: `testBuild(BUILD + CHEST_ACCESS)` falla con `build: deny`.

## 2. Fix de interacción (plugin)

- [x] 2.1 Pasar `ChestListener.onInteract` a `EventPriority.LOW` con `ignoreCancelled = true`, actuando solo en el cofre configurado; verificar con `bash server/plugins-src/mx-event-chest/build.sh` sin warnings y boot limpio tras el deploy.
- [x] 2.2 Guarda de doble apertura: si el jugador ya tiene vista abierta, el segundo click no crea otra vista ni consume el 1x dos veces (sin auto-cierre: `InventoryCloseEvent` consumiría el claim); verificar por revisión de código que no hay camino de doble entrega.
- [ ] 2.3 Loguear en `MONITOR` cuando el evento llega cancelado por otro plugin (jugador, mundo, coords, item en mano, agachado), sin auto-reportarnos; verificar el `WARNING` en vivo con la región temporalmente en `build: deny` o un click sin login.
- [x] 2.4 Renderizar códigos de color `&` en nombres, lore, título del inventario y mensajes (legacy ampersand, no `§`); verificar en vivo que el lote del cofre y los mensajes del plugin muestran colores, sin literales `&6`.

## 3. Aislamiento per-player

- [ ] 3.1 Con dos cuentas abriendo el cofre a la vez: cada una ve el lote completo; una reclama y la otra sigue viendo el suyo sin reducción.
- [x] 3.2 Confirmar que el inventario real del cofre queda intacto después de N aperturas y que el plugin nunca llama a abrir el cofre vanilla (revisión de código + comparación del contenido antes/después). (Evidencia: `data get block 3 47 0 Items` -> `[]` tras los reclamos; el codigo solo llama a `openInventory(ClaimHolder)`.)

## 4. Protecciones (región + locks)

- [x] 4.1 Verificar que romper, colocar, hopper, explosión y pistón sobre el cofre siguen bloqueados después del cambio (región + listeners).
- [x] 4.2 Región `event-chest` (1 bloque, prioridad 300) con `build`/`chest-access`/`interact`/`use` en allow y `block-break`/`block-place`/`tnt`/explosiones en deny, aplicada con el servidor detenido y verificada con `rg info`; lock de BlockProt verificado inexistente y documentado. (Lock verificado ya: sin `ACCESS_DENIED` en `3, 47, 0`.)

## 5. Java y Bedrock (en vivo)

- [ ] 5.1 Java: click derecho sin item, con bloque en mano y agachado; los tres abren la vista per-player y ya no sale el deny-message de la plaza.
- [ ] 5.2 Bedrock vía Geyser/Floodgate: mismo flujo y mensajes.

## 6. Docs y cierre

- [x] 6.1 Documentar en `docs/RUNBOOK.md` la causa raíz (testBuild de cofres), la región `event-chest`, el troubleshooting del deny-message y del lock, y en `docs/PLAYER_ACCESS.md` el comportamiento del cofre; verificar que los pasos coinciden con lo desplegado.
- [x] 6.2 Regresión: 1x, repesca, ventana vencida y `/proxevento`; correr `python3 server/scripts/mx-events-check.py` y `openspec validate fix-event-chest-open --strict`.
- [x] 6.3 Desplegar (`mise run deploy`), aplicar la región con el servidor detenido, arrancar y verificar el boot log sin errores y `mxevent status` correcto.

## 7. Cohetes del pilón (datos)

- [ ] 7.1 Los cohetes del pilón de Posada y Año Nuevo tenían `firework_data` ausente en `bonus.yml` (solo Grito lo tenía). Añadir el efecto tricolor/festivo con el mismo formato; verificar que los tres cohetes de pilón explotan en colores al reclamarlos.

## Workflow follow-up

- Archivar el change cuando las pruebas en vivo (tasks 3.1, 3.2, 5.1, 5.2) estén confirmadas.
- Comparte deploy y restart con `harden-mx-event-stack`; verificar ambos tras el mismo arranque.
