# Proposal

## Why

El survival necesita momentos memorables que den tema de que hablar. Hoy las muertes usan el mensaje vanilla en ingles. Este change lo reemplaza por un mensaje propio en espanol Tijuana casual con dos guiños de pelicula: el nombre proyectado en el cielo y un canonazo que suena ahi mismo, sin tocar tumbas ni balance.

## What Changes

- Nuevo micro-plugin `mx-tributes` (survival-only, como `mx-event-chest`):
  - Escucha `PlayerDeathEvent`, suprime el mensaje vanilla y muestra el propio.
  - Filtra superficie overworld + todo The End (Nether y cueva = solo chat, sin holo).
  - Holo personal por viewer: 4 bloques enfrente, visible solo para el, ahi queda 12s.
  - Spawnea holo temporal via DecentHolograms API por 12s; chat en espanol Tijuana casual a todos los online (sin Title: el anuncio es el holo).
  - Canon per-viewer calibrado: `volume 0.5, pitch 0.7, categoria MASTER` en la posicion de cada viewer (su boom a distancia 0, resto del cluster atenuado).
  - Deteccion superficie = `highestBlockY + lightFromSky` (A+B combinadas).
- Nueva dependencia survival-only: `DecentHolograms` (jar + `.jar.version`, `GAMEPLAY_PLUGINS` pair para que no caiga en creative).
- No se instala HereDed (su chat 24h y su TOMBSTONE chocan con GravesX); el micro cubre chat + holo + boom.
- Player-visible strings en espanol (Tijuana casual, sin AI filler).

## Capabilities

### New Capabilities
- `tributes-sky`: reemplazo del mensaje de muerte: trigger, filtro superficie/End, cluster, holo temporal, canon calibrado, textos.

### Modified Capabilities
- Ninguna (whitelist, www, etc. no cambian).

## Impact

- Afecta: `server/plugins-src/mx-tributes/` (nuevo), `server/plugins/deploy.sh` o lista de pins `.env` (DecentHolograms + version), `docs/RUNBOOK.md` (fila gameplay), `www` no toca, `GravesX` no toca (seguimos en NORMAL).
- Riesgos: DecentHolograms API inestable entre versiones (pin exacto); holos fantasmas si no se limpian (cleanup en disable + timeout); Bedrock/Geyser render a +10Y probar con 1 cuenta.
