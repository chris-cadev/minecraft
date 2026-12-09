# Tasks — fix-www-ttfb-cache-poller

## 1. Edge-cache del landing (A)

- [ ] 1.1 Crear la Cache Rule en Cloudflare para `mc.chrislabs.net/` (solo path `/` sin `error` en query → Eligible for cache, respetar `s-maxage`); verificar con `curl -sSI https://mc.chrislabs.net/` frío que `cf-cache-status` es `HIT`/`STALE` y con `/?error=nombre` que es `DYNAMIC` + `private, no-store`.
- [x] 1.2 Documentar la regla en `www/README.md` (sección despliegue/túnel); verificar que el README nombra host, path, excepción de query y rollback (desactivar regla).
- [x] 1.3 Verificar el warmer `*/5 * * * * curl -fsS -o /dev/null https://mc.chrislabs.net/` en labserv001 (`crontab -l`); verificar con un `curl` público que el dominio responde 200.

## 2. Poller fuera del camino caliente (B)

- [x] 2.1 Acotar timeouts de sondeo en `src/lib/mcstatus.ts` (Bedrock total ≤ 3s: RakNet + fallback TCP) registrando hueco (`online = NULL`) sin falso cero; verificar con `npm test` (presencia/mcstatus) en verde.
- [x] 2.2 Evitar solape de ticks en `src/lib/presencia.ts` (rollup/aprendizaje no concurrentes con el sondeo ni entre sí; skip si `corriendo`); verificar con test de no-solape o muestreo de logs sin ticks encimados.
- [x] 2.3 Sondeo configurable en `src/lib/presencia.ts` + `src/lib/mcstatus.ts` (`PRESENCIA_SONDEO`: mapa `backend → host` con fallback a `SERVERS_JSON`; en labserv001 apunta a playit, sin asumir localhost en código) con persistido en SQLite (esquema actual); pasar `PRESENCIA_SONDEO` por `www/compose` + documentar en `www/README.md` y `.env.example`; verificar con `npm test` en verde y un tick manual que registre muestras.
- [x] 2.4 Isla persistente en `src/components/TraficoIsland.tsx` (+ `src/lib/presencia-client.ts`): conserva última medición pintada, el fondo solo sustituye con datos más nuevos y un hueco aislado no revierte a "Cargando…"/"Sin respuesta"; verificar con `test:ui` (presencia) en verde.
- [x] 2.5 Ajustar `PRESENCIA_INTERVALO_MS` según el diagnóstico (solo si el origen sigue > 1s p50) vía env del compose; verificar con 3 rondas de `curl` local a `:4321/` que el p50 baja de 1s con writer activo.
- [x] 2.6 Deploy con `mise run www:build`, `mise run www:push`, `mise run www:deploy`; verificar en prod TTFB frío < 1s y `cf-cache-status: HIT`, más `test:ui` en verde.
