# Proposal

## Why

El survival necesita momentos memorables que den tema de que hablar. Hoy las muertes usan el mensaje vanilla en ingles. Este change lo reemplaza por un mensaje propio en espanol Tijuana casual con dos guiños de pelicula: el nombre proyectado en el cielo y un canonazo que suena ahi mismo, sin tocar tumbas ni balance.

## What Changes

- Nuevo micro-plugin `mx-tributes` (survival-only, como `mx-event-chest`):
  - Escucha `PlayerDeathEvent`, suprime el mensaje vanilla y muestra el propio.
  - Filtra superficie overworld + todo The End (Nether = cueva, creative = fuera).
  - Clusteriza viewers cercanos (radio R=8 tunable) en 1 holo + 1 boom por cluster para no encimar textos.
  - Spawnea holo temporal via DecentHolograms API en centroide+10Y por 12s, visible solo a su cluster; Title + chat en espanol Tijuana casual a todos los online.
  - Canon per-viewer calibrado: `volume 1.0, pitch 0.7, categoria MASTER` en la posicion del viewer (radio 16 cubre el cluster).
  - Deteccion superficie = `highestBlockY + lightFromSky` (A+B combinadas).
- Nueva dependencia survival-only: `DecentHolograms` (jar + `.jar.version`, `GAMEPLAY_PLUGINS` pair para que no caiga en creative).
- No se instala HereDed (su chat 24h y su TOMBSTONE chocan con GravesX); el micro cubre chat + title + holo + boom.
- Player-visible strings en espanol (Tijuana casual, sin AI filler).

## Capabilities

### New Capabilities
- `tributes-sky`: reemplazo del mensaje de muerte: trigger, filtro superficie/End, cluster, holo temporal, canon calibrado, textos.

### Modified Capabilities
- Ninguna (whitelist, www, etc. no cambian).

## Impact

- Afecta: `server/plugins-src/mx-tributes/` (nuevo), `server/plugins/deploy.sh` o lista de pins `.env` (DecentHolograms + version), `docs/RUNBOOK.md` (fila gameplay), `www` no toca, `GravesX` no toca (seguimos en NORMAL).
- Riesgos: DecentHolograms API inestable entre versiones (pin exacto); holos fantasmas si no se limpian (cleanup en disable + timeout); Bedrock/Geyser render a +10Y probar con 1 cuenta.
