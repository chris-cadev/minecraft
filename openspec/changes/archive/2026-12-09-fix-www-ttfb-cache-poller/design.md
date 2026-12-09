# Design — fix-www-ttfb-cache-poller

## Context

Ver `proposal.md` (Why). Estado actual: `src/middleware.ts:conCacheDelLanding` ya emite `s-maxage=60, SWR 300` para `/` anónimo y `no-store` con query, pero Cloudflare responde `DYNAMIC` (medido 2026-12-09: TTFB frío 6-8s, tibio 0.2s). El escritor de presencia (`src/lib/presencia.ts:iniciarPoller`) corre en el mismo proceso Node que el SSR y usa `node:sqlite` síncrono + pings con timeout de hasta 2.5s (Bedrock: RakNet + fallback TCP = hasta ~5s por unidad).

## Goals / Non-Goals

- Goals: visitante frío < 1s vía edge; origen < 1s p50 con writer activo; sin cambios visuales/copy.
- Non-Goals: no tocar `/mapa/`, admin, overlay, ni el modelo de datos de presencia; no reescribir el SSR a estático.

## Decisions

1. **Cache Rule en Cloudflare (no código) como fix primario.** Alternativa (subir `s-maxage` en código) descartada: el edge ya ignora la cabecera sin regla. La regla mira `http.host eq mc.chrislabs.net AND http.request.uri.path eq "/" AND NOT http.request.uri.query contains "error"`. Documentada en `www/README.md`, aplicada en dashboard (fuera del repo).
2. **Estado de servidores como isla persistente (sticky).** `TraficoIsland`/`DonarIsland` ya hidratan con `client:visible/idle`; el cambio es de comportamiento: la isla conserva la última medición pintada (badge + números + edad) y el refresco de fondo solo la sustituye con datos más nuevos, jamás con vacío/cargando. Un hueco aislado baja cobertura en la curva pero no tumba el badge. Alternativa (re-render SSR por request con ping en vivo) descartada: fue lo que se quitó en `www-preact-lazy` por bloquear el TTFB.
3. **Sondeo configurable vía `PRESENCIA_SONDEO`, persistido en SQLite.** El worker resuelve cada objetivo desde `PRESENCIA_SONDEO` (mapa `backend → host`, JSON en env) con fallback al `host` de `SERVERS_JSON`; en labserv001 el mapa apunta a playit y el worker corre en localhost, pero el código jamás asume localhost — otro deploy solo cambia env. Escribe en SQLite con el esquema actual (`presencia_samples` + rollups horarios + banda típica) y la isla lee de ahí: lo cargado permanece. Alternativa (ping directo a puertos locales del MC) descartada: no refleja lo que ve un jugador (túnel, Geyser, latencia real) y duplica caminos de medición. Alternativa (JSON en vez de SQLite) descartada: el esquema, los índices únicos de dedupe y los tests ya existen en SQLite.
4. **Acotar el sondeo, no moverlo de proceso (v1).** Alternativa (proceso/worker separado para presencia) descartada por costo: el compose ya aísla `www` vs `admin`, y un servicio más complica el deploy. En v1: timeout Bedrock total ≤ 3s (RakNet 1.5s + TCP 1.5s o solo-TCP rápido), `consolidarHoras`/`aprenderTipica` con guarda de tiempo (skip si el tick anterior sigue corriendo — ya existe `corriendo`, extenderlo al rollup) y `PRESENCIA_INTERVALO_MS` mayor si el diagnóstico lo pide.
5. **Warmer como red, no como fix.** El cron `*/5 * * * * curl https://mc.chrislabs.net/` (ya documentado) se verifica pero no sustituye la Cache Rule: con HIT el warmer casi no pega al origen.

## Risks / Trade-offs

- [Cache Rule sirve snapshot de hasta 60s] → Mitigación: el landing anónimo ya es snapshot por diseño (tráfico se hidrata por `/api/presencia`); `?error=` excluido.
- [Timeout más corto marca hueco en red lenta] → Mitigación: hueco ≠ vacío por contrato (`online=NULL`, baja cobertura, chip ámbar); preferible a bloquear el loop 5s.
- [Rollup diferido atrasa la curva horaria] → Mitigación: la curva es histórica por hora; un tick de retraso no mueve el TTFB del visitante.

## Migration Plan

1. Aplicar Cache Rule → verificar `cf-cache-status: HIT` en frío + `DYNAMIC` con `?error=`.
2. Deploy `www` con timeouts/intervalo nuevos (`mise run www:build/push/deploy`).
3. Rollback: desactivar la regla (vuelve a `DYNAMIC`, comportamiento actual); revertir env `PRESENCIA_*` + redeploy.

## Open Questions

Ninguna que bloquee: el diagnóstico (`measure-www-ttfb-origin`) confirma los números antes de fijar timeouts finales.
