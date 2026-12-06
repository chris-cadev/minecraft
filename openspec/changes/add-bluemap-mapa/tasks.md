# Tasks

## 1. Medición labserv001 (gate de diseño)

- [x] 1.1 Medir disco/RAM/CPU y tamaño del mundo (`df -h`, `free -h`, `nproc`, `du -sh ~/services/minecraft/world*`) y verificar que el radio de render propuesto cabe, registrando los números en el change.
- [x] 1.2 Verificar pin BlueMap compatible con MC 26.3 Paper (Modrinth/Hangar `game_versions`) y volcar el esquema real de `plugins/SimpleTP/homes.mv.db` (tablas/columnas de homes) y un ejemplo de `world/playerdata/*.dat` (Pos/Rotation/Dimension), registrando el pin y el esquema.
- [x] 1.3 Documentar en el change el radio de render, distancia de cámara cenital/vista y hora del cron derivados de 1.1–1.2, y verificar que un revisor puede reproducir la decisión con los números registrados.

## 2. BlueMap en survival

- [x] 2.1 Añadir pin `BLUEMAP_VERSION` a `.env.example` (+ default en `common.sh`) y fetch del jar en `server/scripts/deploy.sh`, y verificar con `deploy.sh --fetch-only` que el jar resuelve para MC 26.3.
- [x] 2.2 Comisionar `server/plugins/BlueMap/` (mundos: solo overworld, radio de 1.3; webserver bind `127.0.0.1:8100`) y verificar en labserv001 tras `mise run deploy` que el puerto responde en loopback y el primer `full-render` manual termina.
- [x] 2.3 Programar render diario nocturno (cron host 03:00) y verificar que un ciclo completo actualiza los tiles y `/mapa` (vía proxy de §3) los muestra.

## 3. Caddy /mapa en el compose

- [x] 3.1 Añadir servicio `caddy` a `www/docker-compose.yml` (+ override labserv001, `Caddyfile`: `/` → `www:4321`, `handle_path /mapa/*` → `host.docker.internal:8100`, `extra_hosts: host-gateway`, red `mcweb`) y verificar en local que `/` sirve www y `/mapa/` proxea a un stub.
- [x] 3.2 Re-apuntar el túnel `mc_www` a `http://caddy:80` (config + `www/scripts/www-deploy.sh` / tasks `mise www:deploy`), desplegar en labserv001 y verificar `https://mc.chrislabs.net/` (www intacta) y `https://mc.chrislabs.net/mapa/` (cliente BlueMap) con 200.
- [x] 3.3 Documentar el rollback (re-apuntar túnel a `www:4321` y bajar Caddy) en `www/README.md` y verificar que cada comando documentado corre tal cual está escrito.

## 4. Snapshot-svc (homes + fallback, doble toma)

- [x] 4.1 Implementar lector de homes (H2 según esquema de 1.2) + fallback NBT de `playerdata` (filtro overworld, UUID→nombre vía whitelist/usercache) y verificar contra copias reales con un fixture que cubre: jugador con N homes, jugador sin homes, home/pos en Nether (omitida con log).
- [x] 4.2 Implementar capturas Playwright (cenital top-down rot 0 + vista perspective trasera con pitch del home, encuadre fijo) a `/archivo/<YYYY-MM-DD>/<jugador>[-<home>]-{cenital,vista}.png` y verificar que un run de prueba produce los pares con nombres estables.
- [x] 4.3 Integrar el svc al compose (volumen `mapa-archivo`, cron post-render ~03:30 en red interna contra Caddy) y verificar en labserv001 que `/archivo/<fecha>/` contiene los pares del día sin romper el run anterior.

## 5. Verificación punta a punta

- [x] 5.1 Verificar en producción que `https://mc.chrislabs.net/mapa/` muestra el overworld renderizado y que `/archivo/<fecha>/` trae cenital+vista por cada home (y fallback por jugador sin homes), con Nether/End ausentes en v1.
- [x] 5.2 Medir duración del run (render + snapshots) y disco tras una semana, y verificar que cabe en la ventana nocturna; si excede, registrar el follow-up de acote (tope de homes o radio menor).
