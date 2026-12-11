# Design: add-tributes-sky-hologram

## Context

Ver proposal.md (Why). Estado actual: survival Paper + Geyser, GravesX (tumbas cap 7 FIFO), sin hologramas ni anunciador de muertes. Patron existente: micro-plugin `mx-event-chest` (Java 21, Paper API, `server/plugins-src/`, version via `MXEVENTCHEST_VERSION`, gameplay-only). DecentHolograms aun no instalado. Solo se evalua en `PlayerDeathEvent` (costo despreciable), no hay listeners per-tick/move.

## Goals / Non-Goals

Goals: flash por muerte (no diario), 1 holo+boom por cluster R=8, filtro superficie/End, boom uniforme, limpieza total.
Non-Goals: no TOMBSTONE propio (GravesX sigue), no lista 24h persistente, no seguir al jugador en movimiento (holo fijo 12s), no tocar creative, no UI/admin nueva.

## Decisions

1. **Micro `mx-tributes` + DecentHolograms API (no HereDed).**
   Por que: HereDed trae chat 24h + TOMBSTONE que choca con GravesX y no hace holo-en-posicion ni clusters. DH expone `DHAPI.createHologram(name, loc, false)`, `setHologramLines`, `setShowPlayer/hide`, `setDefaultVisibleState(false)` — justo lo necesario. Alternativa descartada: HereDed en NORMAL + config — no resuelve holo por posicion ni dedup.

2. **Filtro superficie A+B: `highestBlockY-2` AND `lightFromSky>0`; End=true, Nether=false.**
   Por que: A sola falla en aleros, B sola falla de noche y con vidrio; combinadas cubren casas y cuevas (patron de plugins de clima). `hasSkyLight()` como guard por mundo. Alternativa descartada: raytrace al cielo — exacto pero innecesario a este volumen.

3. **Holo personal por viewer, estatico, enfrente (sin clusters ni follow).**
   Un show = una muerte = un holo por viewer (`trib-<id>-<jugador>`), a `holo-distance` (maximo) enfrente de sus ojos (+0.5Y), solo visible para el (`setDefaultVisibleState(false)` + `setShowPlayer`). Con raycast anti-bloqueo (`add-holo-always-visible`): si hay pared en medio, al aire libre delante. Aparece una vez y queda fijo 12s; el render lo orienta al viewer. Sin repeating-tasks ni `moveHologram`: menos paquetes, sin flicker. El muerto lo ve aunque reaparezca lejos.

4. **Cola FIFO por cluster + supresion del vanilla.**
   `event.deathMessage(null)` en el listener (prioridad alta) y mensaje propio por chat. Cola en memoria global: un show activo (12s) + pendientes FIFO; al terminar, scheduler saca el siguiente. Cap de cola 5 con drop + log si se desborda. Por que: evita solape de holos/booms y doble mensaje; simple y sin persistencia (una masacre no deja deuda tras restart).

5. **Cabeza del caido como linea de item del holo.**
   `PLAYER_HEAD` con `SkullMeta.setOwningPlayer(offlinePlayer)` agregado vía `DHAPI.addHologramLine(holo, itemstack)` por encima del texto (max 3 lineas + head). Todo por reflexion en `HoloBridge`, igual que la creacion: sin dependencia dura. En offline-mode la textura puede no resolver (head default) — aceptado, el show no se rompe. Alternativa descartada: textear el nombre sin head — menos cine.

6. **Canon local UNA vez en el punto de muerte: `MASTER, vol 1.0, pitch 0.5`, sonido `ENTITY_GENERIC_EXPLODE`.**
   Por que: explosion profunda = canon de los Juegos; como sonido de mundo se atenua con la distancia (`radio=16*volume` da radio 16): quien esta lejos no lo oye, quien esta cerca lo oye como canon sin ser escandaloso. Tocar en punto de muerte no escala al mapa +-5000. Bedrock/Geyser lo traduce igual. Alternativa descartada: boom per-viewer (le llegaba fuerte a todo el mapa) y `/playsound` con volume gigante.

7. **DecentHolograms como dependencia survival-only via `GAMEPLAY_PLUGINS` pair.**
   Pin exacto en `.env` + `.jar.version`, igual que resto de gameplay. Creative no lo recibe. Rollback = `rm` remoto + restart (RUNBOOK).

8. **Catalogo de causas en espanol (con fallback).**
   `DeathCauses` mapea `DamageCause` + asesino (jugador/mob) a plantilla ES Tijuana. Sin conteo de en pie (survival con respawn). Causas: PvP, mob, proyectil, caida, fuego/lava, ahogado, explosion, magia/veneno/wither, rayo, vacio, asfixia, hambre, aplastado, generico. Sin NMS ni `deathMessage` vanilla: se lee `getLastDamageCause` y, si es `ENTITY_ATTACK` por jugador, `getKiller`. Placeholders `<caido>`, `<asesino>` (`<vivos>` queda soportado en render pero sin uso).

## Risks / Trade-offs

- [Holos fantasmas si crash/reload a mitad de los 12s] → cleanup en `onDisable` + reaper que borra `trib-*` al enable; nombres no persistentes (`persist=false`). La cola es en memoria y se descarta en disable (muertes viejas no se repiten).
- [Masacre (5+ muertes en 10s)] → cola FIFO por cluster con cap 5 + drop con log; la cola es en memoria y se descarta en disable.
- [DH API rompe entre versiones] → pin exacto, compilar contra esa version, probar en creative primero.
- [Viewer bajo alero marcado "afuera"] → aceptado; solo afecta a quien esta justo en el borde, y recibe un holo extra 12s, no rompe nada.
- [Casa de vidrio = "afuera"] → aceptado y hasta con sentido (ve el cielo).
- [Bedrock no ve bien a +10Y con niebla] → probar con 1 cuenta Geyser; fallback: el chat igual llega.

## Migration Plan

1. Deploy a creative: DH jar + `mx-tributes` SNAPSHOT, `R=8`, probar muerte overworld/cueva/Nether/End con 2 cuentas juntas y separadas.
2. Deploy survival: `mise run deploy` (world-safe), verificar `logs`, `/hd`-like status command del micro.
3. Rollback: borrar jars remotos (`mx-tributes.jar`, `decentholograms.jar`) + restart; sin migracion de datos.

## Open Questions

- Texto exacto del holo (2 vs 3 lineas, incluir causa de muerte?) — no cambia specs ni tareas, se define en config.yml.
- Sonido exacto (`ENTITY_GENERIC_EXPLODE` vs `ENTITY_DRAGON_FIREBALL_EXPLODE`) — tunable en config, default el primero.
