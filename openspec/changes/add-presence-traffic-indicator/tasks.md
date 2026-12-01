# Tasks

## 1. Presence data layer

- [x] 1.1 Add an explicit reachability field to `LiveStatus` in `www/src/lib/mcstatus.ts` (`{online:false}` stays the badge mapping, but the sampler can tell a timeout from a zero) and verify with a `www/test/presencia.test.mjs` case that a failed probe and a 0-player probe are distinguishable
- [x] 1.2 Create `presencia_samples`, `presencia_horas`, `presencia_tipica` in `www/src/lib/db.ts` using the existing `CREATE TABLE IF NOT EXISTS` + light `ALTER TABLE` style, with `UNIQUE(instance, ts)`, and verify by reopening an existing DB twice without error in `www/test/presencia.test.mjs`
- [x] 1.3 Add `www/src/lib/presencia.ts` with the sampler: resolve worlds from `SERVERS_JSON`, collapse Java+Bedrock rows of the same `backend` into one world, probe once per world per tick, and verify a two-rows-one-backend fixture stores one occupancy row
- [x] 1.4 Implement gap handling (no interpolation, ignore gaps longer than 2× the poll interval, record `reachable` per sample) and verify a synthetic hole lowers `coverage` instead of writing a zero
- [x] 1.5 Implement the hourly rollup (average, peak, coverage) in local time from `PRESENCIA_TZ`, plus 48h raw retention, and verify with fixed timestamps that a UTC-shifted host still buckets into the right local hour
- [x] 1.6 Arm the poller with a module-level `ensurePresencia()` in `www/src/middleware.ts` when `PRESENCIA_WRITER=1` (Astro 5.18 here has no `src/instrumentation.ts`), and verify the module is a no-op when the gate is off

## 2. Baseline and read path

- [x] 2.1 Seed the declared 7×24 baseline from `PRESENCIA_BASELINE` into `presencia_tipica` with `source='declared'`, following the `DONACIONES_META` env pattern, and verify malformed or absent JSON degrades to no baseline rather than throwing
- [x] 2.2 Implement the observed override (per weekday+hour bucket, only when 3-week coverage passes the threshold) and verify in `www/test/presencia.test.mjs` that a thin bucket keeps the declared value and a thick bucket switches to observed p50/p75
- [x] 2.3 Build the view-model (`estado`, `nivel`, `concurrency`, `edad`, `curva`, `banda`) in `presencia.ts` covering the states from the `www-site` spec, and verify each state with a fixture
- [x] 2.4 Add `www/src/pages/api/presencia.ts` returning the view-model with `Cache-Control: public, max-age=<poll interval>`, and verify it answers 200 with an explicit no-data state when the tables are empty
- [x] 2.5 Document the new env vars (`PRESENCIA_WRITER`, `PRESENCIA_TZ`, `PRESENCIA_BASELINE`, poll interval) in `www/.env.example` and the "Servidores" section of `www/README.md` as **optional**, and verify `bash www/scripts/check-www-env.sh` still passes without them

## 3. Reusable traffic component

- [x] 3.1 Create `www/src/components/Trafico.astro` taking `grupo` (plus `compacto` and `titulo`), rendering only from the view-model so it can be mounted anywhere, and verify it renders server-side with no client JS present
- [x] 3.2 Implement the six-state rendering in Spanish with a next step in the site's tone, keeping "casi vacío" (measured) visually distinct from "sin datos" (not measured), and verify the state table from the `www-site` spec one case per state
- [x] 3.3 Render the typical band and current-hour marker as inline SVG from `curva`/`banda`, with no band when the baseline is missing, and verify a no-baseline fixture renders the level without an empty axis
- [x] 3.4 Add one delegated client script keyed by `data-*` attributes (`ServerGrid.astro:110` style) that polls `/api/presencia` per mount, pauses on `document.hidden`, prints the sample age, and verify two mounts on one page refresh independently in a `www/test/` case alongside `lightbox.test.mjs` conventions
- [x] 3.5 Keep the updating text out of any `aria-live`/`role="status"` region (the static `.vacio` blocks keep theirs) and verify the rendered markup has no live region on the changing node

## 4. Home page wiring

- [x] 4.1 Remove the request-time `loadLiveStatuses()` call from `www/src/pages/index.astro` and render `ServerGrid` from the newest sample instead, verifying `/` still returns 200 with the badge when the sampler has never run
- [x] 4.2 Update `www/src/components/ServerGrid.astro` to consume the shared view-model so its badge and the component can never disagree, and verify the four existing badge behaviors (players / 0 players / unreachable / Bedrock inheritance) still hold
- [x] 4.3 Mount `Trafico` once per world group inside the "Nuestros mundos" section and verify with `UI_SKIP_BUILD=1 node www/test/` conventions that the section reads correctly with a live sample and with none
- [x] 4.4 Add `test/presencia.test.mjs` to the `test` script in `www/package.json` and verify `npm --prefix www test` passes end to end

## 5. Rollout and status

Estado real de labserv001 tras aplicar este cambio:
- Imágenes `registry:5000/mc-{www,admin,applier}:presencia-1` (build + push desde el árbol de trabajo).
- `WWW_TAG=presencia-1` en el `.env` del target; `.env` respaldado en `.env.bak-presencia-20261201-1026`.
- **Rollback:** volver a poner `WWW_TAG=latest` en ese `.env` y `up -d --force-recreate www` (la imagen vieja sigue en el registry y en el host).
- `PRESENCIA_WRITER=1` y `PRESENCIA_TZ=America/Tijuana` en el target; `admin` lleva el gate fijado a `""` en compose, así que nunca escribe.
- Queda pendiente solo 5.3 (24h de muestras, incluyendo una noche quieta y la cobertura tras una caída).


- [x] 5.1 Render the stack with `mise run www:config` and confirm the writer gate lands on exactly one service, then deploy stage 1 with the gate off (`mise run www:build`, `mise run www:deploy`) and verify the home page is unchanged apart from the badge source
- [x] 5.2 Enable `PRESENCIA_WRITER=1` on one service and verify after a tick that each backend has exactly one `presencia_samples` row per interval — including a check that the second service writes nothing
- [ ] 5.3 Verify over 24h of samples that a known quiet night shows low occupancy with high coverage, and an outage window shows a coverage dip rather than a zero
- [x] 5.4 Verify against `E2E_BASE_URL=https://mc.chrislabs.net` that a cold `/` no longer blocks on the probe (previously 2.69s, versus ~0.18s cached) and that the badge value matches a direct SLP query within the poll interval
- [x] 5.5 Confirm no page requests a player head, skin, or avatar from any third party, and that no name appears in the presence tables, endpoint response, or markup

## Workflow follow-up

- Archive the change after review, so `server-presence` becomes a main spec and `www-site` picks up the modified live-status requirement.
- Verify the archived result with `openspec show server-presence --type spec`.
