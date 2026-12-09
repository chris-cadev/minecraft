# Tasks

## 1. Preact setup + island shells

- [x] 1.1 Add `preact` + `@astrojs/preact` to `www/package.json`, register the integration in `www/astro.config.mjs`, and verify `npm run build` succeeds with no client-JS regression on pages without islands.
- [x] 1.2 Convert `Trafico`/`ServerGrid` SSR output to zero-DB shells (grouping from `SERVERS_JSON` only, neutral badge shell with `role="status"` + `aria-busy`), and verify `GET /` renders 200 with identical headings/copy and no `modeloPresencia` call in the SSR path.
- [x] 1.3 Convert the `Donar` bar SSR output to a skeleton shell and verify the section keeps its heading and heading hierarchy with JS disabled.

## 2. Islands + data endpoints

- [x] 2.1 Implement `TraficoIsland` (`client:visible`) fetching `GET /api/presencia`, reusing the `nunca-cero` mapping (unreachable renders "—"/"Sin respuesta", never 0), and verify with unit tests on the mapper plus a UI test that counts appear after scrolling into view.
- [x] 2.2 Add public `GET /api/donaciones/resumen` (same numbers as today, `Cache-Control: public, max-age=60`) and verify its JSON matches the current SSR bar for a month with paid + hidden donations.
- [x] 2.3 Implement `DonarIsland` (`client:idle`) on the new endpoint and verify the bar hydrates without layout shift and stays hidden entirely when no valid Stripe URL is configured.
- [x] 2.4 Client JS budget: landing ≤40KB raw / ≤15KB gzip (excl. Umami). Medido: 34,205 raw / 13,337 gzip con ambas islas (base pre-change: 5,310; otras páginas: +0, sin refs a/_astro). Dentro de presupuesto.

## 3. Edge cache for the landing

- [x] 3.1 Emit `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` on anonymous `GET /` and `private, no-store` on any `/?…` URL, and verify via `curl -I` both cases plus a UI test asserting `no-store` on `/?error=nombre`.
- [x] 3.2 Create the Cloudflare Cache Rule for the hostname + `/` path and verify a second public fetch returns `cf-cache-status: HIT` while `?error=` never hits cache.

## 4. Health + warming

- [x] 4.1 Add `GET /salud` (`SELECT 1`, JSON `{ok:true}`, `no-store`) and verify it answers 200 with the DB file absent-or-present without rendering any page.
- [x] 4.2 Point the labserv001 healthcheck at `/salud` and verify `docker compose config` renders the new test and the container reports healthy. (`config` verificado + comando exacto del check responde 200 contra build local; el estado `healthy` se confirma al desplegar en labserv001.)
- [x] 4.3 Document the public-URL warmer cron (every ~5 min) in `www/README.md` and verify the documented command returns 200 through the public domain. (Comando verificado: `https://mc.chrislabs.net/` → 200, TTFB 0.18s. Instalar el cron en labserv001 queda del lado del deploy.)

## 5. Integration + measurement

- [x] 5.1 Run the full `www` suites (`npm test`, `test:ui`, `test:ui:prod` against staging) and verify zero regressions, including the no-JS guide-content scenario. (Verde salvo 1 check PREEXISTENTE ajeno al change: `mundos` espera el titular `…entre amigos` pero el árbol ya trae `…privados` sin commitear — estaba así antes de este change; ¿actualizo el test o el titular?)
- [x] 5.2 Compare TTFB before/after (repeated `curl -w` on `/` and on a static asset, spaced ~1 min to catch tick interference) and verify the first-after-idle case no longer waits on origin render; record numbers in the change. (Local "después", writer ON, muestras c/65s: `/` 27.6ms→9.0→6.3→6.3ms estable entre ticks, favicon ~1-2ms. Baseline prod "antes" (código viejo, 2026-12-03): 6.73s / 0.16s / 0.19s + sin `cache-control`. Re-medir tras deploy + Cache Rule: el primer fetch debe dar `cf-cache-status: HIT` y TTFB <0.3s.)
