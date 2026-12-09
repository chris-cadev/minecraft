# Proposal

## Why

El primer visitante tras silencio paga 6-8s de TTFB en `/`. El middleware ya manda `s-maxage=60, stale-while-revalidate=300` pero Cloudflare responde `cf-cache-status: DYNAMIC` (no cachea HTML sin Cache Rule), y el escritor de presencia + SQLite síncrono compiten con el SSR en el único event loop de Node.

## What Changes

- A (edge): Cache Rule en Cloudflare para `mc.chrislabs.net/` que haga el HTML cacheable y respete `s-maxage=60` + SWR 300s; `?error=*` sigue `private, no-store` (ya lo manda el middleware).
- B (origen): quitar al poller de presencia del camino caliente del request — timeouts de sondeo más cortos para hosts inalcanzables, rollup/aprendizaje fuera del tick que atiende visitas, y/o intervalo de sondeo mayor; sin cambiar lo que pinta la página.
- Verificar warmer cada 5 min (ya documentado en `www/README.md`) como red de seguridad, no como fix.
- Estado de servidores como isla con estado persistente: una vez cargado el estado vivo (conteos/badge) se queda pintado; el refresco de fondo no lo tumba a "cargando" ni lo parpadea.
- Sondeo vía playit configurable por env: el worker jala las URLs que diga `PRESENCIA_SONDEO` (mapa backend→host; vacío = `host` de `SERVERS_JSON` como hoy) y persiste en SQLite; en labserv001 ese mapa apunta a playit ejecutado desde localhost, pero cualquier otro host se configura sin tocar código.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `www-site`: el landing anónimo debe servirse desde edge-cache (TTFB de visitante frío < 1s) y el SSR no debe bloquearse por el sondeo de presencia.

## Impact

- Cloudflare: una Cache Rule (fuera del repo, documentada en `www/README.md`).
- `www/`: middleware/cabeceras (si falta algo para la regla), `src/lib/presencia.ts` + `src/lib/mcstatus.ts` (timeouts/intervalos), compose (`PRESENCIA_*`).
- Sin cambios visuales ni de copy; `/mapa/`, admin y API intactos.
