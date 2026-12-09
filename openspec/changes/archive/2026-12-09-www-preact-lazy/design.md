# Design

## Context

Facts that shape the approach (see `proposal.md` for motivation):

- `www/` is Astro SSR (`output: 'server'`, `@astrojs/node` standalone), one Node process, no UI framework (`preact`/`react`/`vue` absent from `package.json`).
- `GET /` (`www/src/pages/index.astro`) runs ~15 synchronous SQLite queries per render (`resumenMesDonaciones` + `aplicarMuestras` + one `modeloPresencia()` per world in `ServerGrid` → `Trafico`). `DatabaseSync` blocks the single event loop per query.
- `www/src/lib/presencia-client.ts` already paints badges, counts and curves from `GET /api/presencia` (shared loop, one fetch per page, pauses on hidden tabs). Lazy rendering reuses it instead of replacing it.
- The presence poller (`iniciarPoller` from `middleware.ts` import side-effect) and the Twitch IRC ingest (`ensureChatIngest`, one WebSocket per process in both `www` and `admin` against the same `/data/whitelist.db`, no `busy_timeout`) stay where they are in this change.
- No HTML page emits `Cache-Control`; only `/api/presencia` does. The Docker healthcheck (`docker-compose.labserv001.yml`) renders all of `/` every 10s from inside the container, so it warms origin but never the edge/tunnel path.

## Goals / Non-Goals

**Goals:**

- `GET /` SSR does (almost) zero database work; dynamic zones hydrate on the client.
- The edge can serve a snapshot to the first visitor after idle while origin revalidates.
- Container healthchecking stops paying for a full page render.

**Non-Goals:**

- Moving the presence poller or the IRC ingest out of the web process (documented follow-up).
- Changing presence semantics, the SQLite schema, or any page other than `/` (+ the new `/salud`).
- Changing copy, visual tokens, or heading structure.

## Decisions

### 1. Preact islands (`@astrojs/preact`), not vanilla scripts

Two islands: `TraficoIsland` with `client:visible`, `DonarIsland` with `client:idle`. Rationale: viewport/idle scheduling, SSR fallback to shell, and component boundaries come for free; Preact (~4KB) is the smallest fit for SVG + numbers. Alternative considered — extending the existing vanilla `presencia-client.ts` with `IntersectionObserver`: zero new deps, but hand-rolled scheduling and no SSR-shell contract. Preact wins because the shell/hydrated contract becomes explicit in component props.

### 2. Islands fetch, SSR embeds nothing

`TraficoIsland` fetches the existing `GET /api/presencia` (per-`unidad` query already supported); donation summary gets a new tiny public endpoint `GET /api/donaciones/resumen` (same numbers as `resumenMesDonaciones`, `Cache-Control: public, max-age=60`). Alternative — inlining JSON into SSR HTML — rejected: it puts the DB reads back into `/`.

### 3. Zero-DB SSR shells

`ServerGrid` keeps grouping from `SERVERS_JSON` (env only, no DB). Badges render a neutral shell (`···`, `role="status"`, `aria-busy="true"`); `Trafico` shell keeps headings, axes and the Discord fallback line so SEO/AT lose nothing. No-JS visitors get addresses + the static neutral line, page still 200.

### 4. Edge caching only for anonymous landing, with query bypass

`GET /` emits `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` **only when the URL has no search params**. Any `?` (notably `?error=…&nombre=…` from the whitelist PRG, which echoes user input) emits `private, no-store` instead — caching a personalized URL would leak one visitor's nick/contact to the next. Deployment note: Cloudflare does not cache HTML by default, so this also requires a Cache Rule for the hostname+`/` path ("Cache Everything" behavior); without it the header is inert but harmless.

### 5. `/salud` + public warmer

New `GET /salud` (`prerender: false`): opens the DB, runs `SELECT 1`, returns `{ok:true}` as JSON with `no-store`. The labserv001 healthcheck switches to it. Separately, a host cron every ~5 min curls the public URL (through edge + tunnel + real SSR) — documented in `tasks.md`/README, not repo code. The cron is best-effort warming; correctness never depends on it thanks to decision 4.

## Risks / Trade-offs

- [Risk] Cloudflare ignores the `s-maxage` header without a Cache Rule → Mitigation: the CF Cache Rule is a checklist item in `tasks.md` with a `curl -I` verification step; header without rule degrades to today's behavior, never worse.
- [Risk] Stale snapshot shows outdated presence/donations for ≤60s → Mitigation: islands re-fetch on load anyway, so numbers self-correct within a second; copy never depends on the snapshot.
- [Risk] Personalized `?error=` URL cached at edge → Mitigation: query URLs are `private, no-store` (decision 4) + a UI test asserting `Cache-Control` on `/?error=nombre`.
- [Risk] Client JS grows (Preact + islands) next to Umami `recorder.js` → Mitigation: budget check in tasks (compare `dist/` client bytes before/after; islands are route-scoped, other pages unaffected).
- [Risk] Shell vs hydrated double source of truth drifts → Mitigation: the "never a zero, unreachable ≠ empty" contract lives in the spec delta, covered by unit tests on the mapper, not on Preact internals.

## Migration Plan

1. Ship `/salud` + switch healthcheck to it (rollback: revert compose file, old `fetch /` check still passes).
2. Ship islands + zero-DB SSR (rollback: redeploy previous image tag; page renders as before, only heavier).
3. Add `Cache-Control` on `/` + create the CF Cache Rule; verify with `curl -I` (anonymous 200 has `s-maxage`; `?error=` has `no-store`; `cf-cache-status` shows HIT on second public fetch).
4. Add host cron warmer (5 min) + README note.

Follow-up explicitly left out: extract presence poller and IRC ingest from the web process; add `busy_timeout` to `getDb()`.

## Open Questions

- None blocking. Warmer cadence (5 min vs 2 min) can be tuned after the first week of TTFB samples without touching specs or tasks.
