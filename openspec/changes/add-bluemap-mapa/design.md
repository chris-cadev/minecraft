# Design

## Context

Ver `proposal.md` (Why). Estado actual: Paper survival en labserv001 (`~/services/minecraft`, mundo preservado por rsync); web `net_chrislabs_mc` en `~/services/net.chrislabs/mc/www` con túnel Cloudflare `mc_www` → `http://www:4321` directo (sin proxy). BlueMap y squaremap evaluados en explore: BlueMap elegido por vista 3D/inclinada. MC 26.3 — compatibilidad del pin por verificar en medición.

## Goals / Non-Goals

**Goals:** `/mapa` en el mismo host vía Caddy; render diario overworld-only; snapshot diario doble-toma por home (todos) + fallback playerdata; archivo fechado listo para futuro timelapse.
**Non-Goals:** ffmpeg/timelapse, waypoints como fuente, Nether/End, mapa en creativo, tiempo real/live markers garantizados, mapa público con control de privacidad fino (v1: mismo acceso que la web).

## Decisions

1. **Caddy como único ingress (vs. reglas path del túnel).** El `config.yml` de cloudflared podría rutear por path, pero no hace strip de prefijo ni sirve `/archivo` estático después. Caddy en red `mcweb` con `handle_path /mapa/* → host.docker.internal:8100` (receta oficial BlueMap) + `/ → www:4321`; túnel re-apuntado a `http://caddy:80`. Alternativa (segundo hostname `mapa.`) rechazada: el usuario pidió reutilizar path.
2. **BlueMap atado a loopback.** `webserver.conf` con bind `127.0.0.1:8100`; Caddy lo alcanza por `host-gateway` (patrón ya usado por `applier`). Sin puertos host nuevos.
3. **Fuente de capturas: homes H2 primero, playerdata fallback.** `homes.mv.db` (H2/MVStore) leído con driver H2 en el snapshot-svc; `playerdata/<uuid>.dat` (NBT) solo para UUIDs sin homes; `Dimension` filtra overworld; UUID→nombre vía `whitelist.json`/`usercache.json`. Alternativa RCON/`data get` rechazada (frágil, requiere servidor arriba y polling).
4. **Encuadre fijo, centro variable.** Cenital: top-down, rot 0, distancia fija (a calibrar, ej. ~300). Vista: perspective, cámara a distancia fija detrás + arriba del home, pitch del home respetado. Nombres `<jugador>-<home>-{cenital,vista}.png` estables para futuro timelapse por sufijo.
5. **Orden diario: render → snapshots.** Cron host 03:00 `bluemap full-render`; snapshot-svc espera fin (marker/API) y corre ~03:30 con Playwright contra `http://caddy/mapa` (red interna, sin salir por Cloudflare). Tope: sin tope de homes en v1 (decisión explícita del usuario); si el run excede ventana, tarea follow-up lo acota.

## Risks / Trade-offs

- [Primer full-render horas + GBs] → Medición previa (T1) fija radio y retención; overworld-only v1.
- [BlueMap sin build para MC 26.3] → T1 verifica Modrinth/Hangar; fallback: pin compatible o congelar versión MC del mapa.
- [Homes H2: esquema SimpleTP desconocido] → T-primera del snapshot: volcar `homes.mv.db` real en labserv001 antes de codificar el lector.
- [Jugadores sin homes ni playerdata] → se omiten con log; no rompe el run.
- [Doble toma × N homes escala con jugadores] → v1 sin tope por pedido; monitorear duración del run.
- [Bases visibles públicamente] → v1 mismo acceso que la web; control fino (ocultar jugadores/marcadores) como follow-up si se pide.

## Migration Plan

1. Medición labserv001 (solo lectura). 2. BlueMap instalado con render manual + verificación loopback. 3. Caddy en compose + túnel a Caddy (rollback: re-apuntar túnel a `www:4321` y bajar Caddy). 4. Snapshot-svc con 1-2 homes de prueba. 5. Cron diario + verificación `https://mc.chrislabs.net/mapa/` y `/archivo/<fecha>/`.

## Open Questions

- Ninguna que bloquee specs o tareas; radio exacto y distancia de cámara se fijan con la medición (T1–T2).

## Medición 2026-12-06 (T1.1–T1.3, labserv001)

- Disco: 449G total, 366G libres (15% usado). Mundo `world/`: 115M. Tiles BlueMap caben con margen de 100x.
- RAM/CPU: 15Gi (7.7Gi disponibles), 4 cores. Render nocturno sin presión sobre `MC_MEMORY_MAX=4G`.
- BlueMap: `5.30-paper` declara `game_versions` con `26.3` (Modrinth, verificado 2026-12-06). Pin propuesto: `BLUEMAP_VERSION=5.30-paper`.
- Homes (H2 `SIMPLETP_HOMES`, leído con el H2 shadeado del propio `simpletp.jar`, user `sa`): columnas `UUID, NAME, WORLD, X, Y, Z, YAW, PITCH, ICON, CREATED_AT`. Muestra real: 4 homes de `somerice__` en `world` (overworld).
- Fallback playerdata: vive en `world/players/data/<uuid>.dat` (no en `world/playerdata/`), con `Pos`, `Rotation [yaw, pitch]` y `Dimension: minecraft:overworld` (verificado con `nbtlib`).
- UUID→nombre: `whitelist.json` + `usercache.json` (4 whitelisteados, 2 con `.dat`).
- Decisiones derivadas: radio de render generoso (mundo de 115M — radio 5000 sin riesgo); cenital distancia ~250 rot 0; vista 30 atrás + 15 arriba con pitch del home; cron snapshots 03:30 hora del host (el render diario lo cubre el scheduler interno de BlueMap, ver hallazgo T2.3). Reproducible con los comandos de T1.1–T1.2.

## Hallazgos de implementación 2026-12-06 (T2.2–T3.2)

- BlueMap 5.x no tiene opción de bind: escucha en `*:8100` (verificado con `ss`). Compensación: labserv001 solo tiene ingress por túneles (playit para MC, Cloudflare para web); ningún puerto host se publica y el jar nunca sale del sync survival-only. Si algún día hay inbound directo, añadir regla de firewall para el 8100.
- `bluemap render <map>` desde consola devuelve `Incorrect argument for command` en 5.30 (solo responden `reload`, `version`, `help`, `bluemap`=status), pero el file-watcher interno renderizó el mapa completo solo (0→166M tiles) y `bluemap` reporta `map world is updated`. Decisión: sin cron de render — el scheduler interno (`full-update-interval: 1440` + `region-file-check-interval: 5` + `update-cooldown: 60`) mantiene el mapa al día; el cron del snapshot (grupo 4) corre a hora fija sobre un mapa siempre fresco. Follow-up: reportar el quirk del comando a upstream si hace falta forzar renders.
- `tunnel-provision.sh` creó el túnel `mc_www` nuevo pero `route dns` chocó con el CNAME del túnel anterior (`net_chrislabs_net`): hizo falta `route dns --overwrite-dns` manual. El sitio estuvo en 530 ~2 min hasta propagar; luego `/` y `/mapa/` en 200.

## Medición del run 2026-12-06 (T5.2)

- Primer run del snapshot-svc: 5 targets × 2 tomas = 10 PNG en ~3 min (17:24→17:27 UTC), todo en ventana nocturna con margen de 100x.
- Disco: tiles BlueMap 167M + archivo del día 11M, con 364G libres. A ~11M/día, un año de archivo ≈ 4G.
- Follow-up calendario: re-medir en una semana (disco + duración); si el run excede la ventana o los homes crecen mucho, acotar (tope de homes o radio menor).
- Post-cierre: `/mapa` sin barra daba el 404 de Astro porque `handle_path /mapa/*` no cubre la ruta exacta. Fix: `handle /mapa { redir * /mapa/ permanent }` — `redir` con 2 args trata el primero como matcher y hay que poner el `*` explícito (si no, genera `Location: permanent`). Verificado: `/mapa` → 301 → `/mapa/` → 200.
- Post-cierre: marcadores de jugadores apagados (`live-player-markers: false` en `plugin.conf`) para evitar stream-sniping desde el mapa público. Verificado: `/maps/world/live/players.json` responde `{}` y el mapa sigue en 200.
- Post-cierre: marker-sets fijos en `maps/world.conf` — `homes-somerice` (4 homes de SIMPLETP_HOMES: home, aldea, mina, zombie_spawn) + `lugares` (spawn como "Plaza principal submarina"). Sin warps (tabla vacía). Foto fija: actualizar a mano si un home se mueve.
