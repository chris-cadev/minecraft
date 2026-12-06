# Proposal

## Why

El servidor de survival crece todos los días pero ese progreso es invisible: solo se ve entrando al juego. Un mapa web en `mc.chrislabs.net/mapa` más un archivo diario de capturas (cenital + vista) por home de jugador permite explorar el mundo desde el navegador y conservar cómo evoluciona cada base.

## What Changes

- Instalar **BlueMap** en el Paper de survival (Modrinth/Hangar, pin en `.env`, fetch en `deploy.sh`, config overworld-only con radio acotado, render diario nocturno, sin tiempo real).
- Añadir servicio **Caddy** al compose `net_chrislabs_mc` (red `mcweb`): `/` → `www:4321`, `/mapa/*` → BlueMap en el host (`host.docker.internal:8100` con strip de prefijo vía `handle_path`); el túnel `mc_www` pasa a apuntar a Caddy.
- Añadir **snapshot-svc** (contenedor Playwright/Chromium en el mismo compose): tras el render, lee todos los homes de `SimpleTP homes.mv.db` (H2) y por cada home captura 2 PNG (cenital top-down + vista perspectiva anclada al home); jugadores sin homes usan `world/playerdata/*.dat` como fallback (1 par por jugador); guarda en `/archivo/<fecha>/`.
- Medición previa en labserv001 (disco, tamaño de `world/`, RAM/CPU, compatibilidad BlueMap × MC 26.3) como gate del diseño final de radio/retención.

## Capabilities

### New Capabilities
- `bluemap-mapa`: mapa web del survival servido bajo `/mapa` (render BlueMap, proxy Caddy, ingress del túnel).
- `mapa-snapshots`: capturas diarias por home (todos los homes + fallback a última posición) en doble toma y su archivo fechado.

### Modified Capabilities
- (vacío — ningún spec existente cambia requisitos; `www-site` y whitelist quedan intactos)

## Impact

- `server/`: nuevo pin `BLUEMAP_VERSION`, fetch en `scripts/deploy.sh`, config `plugins/BlueMap/` (worlds, radio, webserver bind loopback).
- `www/docker-compose.yml` + `docker-compose.labserv001.yml`: nuevo servicio `caddy` (+ `Caddyfile`), nuevo servicio `snapshot-svc` (+ volumen `mapa-archivo`), túnel `www_cloudflare` re-apuntado a Caddy; `www/scripts/www-deploy.sh` y `mise` tasks `www:deploy` actualizados.
- labserv001: más disco (tiles BlueMap) y CPU nocturna (full-render); puerto BlueMap solo loopback.
- Fuera de alcance explícito: `ffmpeg`/timelapse, waypoints como fuente, Nether/End en v1, mapa en creativo.
