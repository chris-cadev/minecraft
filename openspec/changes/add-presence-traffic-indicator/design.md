# Design

## Context

Measured against production before writing this:

- The ping works. Live cards show `0/20` (survival) and `1/20` (creative); a direct SLP query to `stallion-hard.tun.ply.gg` and `stallion-weeks.tun.ply.gg` returned the same counts.
- The SLP payload contains no `players.sample` key, so names are not reachable through the existing probe path.
- `cf-cache-status: DYNAMIC` on `/`, so the HTML is not cached upstream. First request 2.69s (real ping), following requests 0.18s (30s cache hit in `mcstatus.ts:17`).
- Both worlds run on the same host as the site (`www` container on the `mcweb` network, Paper survival `:25565`/RCON `:25575`, creative `:25565`/RCON `:25576` per `server/scripts/rcon.map`).
- `www/src/lib/db.ts` already owns a shared SQLite volume (`whitelist-data:/data`) with `CREATE TABLE IF NOT EXISTS` plus light `ALTER TABLE` migrations, and `www/src/lib/twitch-chat.ts:114` is the existing "one ingest per process, degrade silently" pattern.
- Direction constraint from `add-offline-skins`: the fleet is moving to `online-mode=false` + AuthMe + SkinsRestorer, so public head/avatar APIs resolve nothing useful for these players — one more reason identities stay out.

Design constraint the lazy-ingest precedent does **not** satisfy: presence must be sampled even when nobody visits the site, so it cannot be started by a request the way `ensureChatIngest()` is.

## Goals / Non-Goals

**Goals:**
- One data path that serves both the badge on the cards and the traffic view, so the two can never disagree.
- A number that is defensible: a period nobody looked at is a gap, never a zero.
- Useful on deploy day without weeks of history.
- The component mountable on any page for any world group without duplicating state logic or client code.

**Non-Goals:**
- Who is playing: no names, no UUIDs, no hashed identities, no distinct-player counts.
- Pushing to the browser (SSE/WebSocket), and any per-visitor real-time channel.
- RCON, plugin, or `server.properties` changes; no credentials in the public container.
- Historical analytics beyond the daily/weekday view (no reports, no exports).

## Decisions

### D1: background sampler, page reads the newest sample
`www/src/pages/index.astro` stops calling `loadLiveStatuses()` and renders from the newest stored sample; a poller probes on a timer instead. Alternative considered: keep the request-time ping and let the browser poll an endpoint that pings on demand — rejected because every visitor would drive the probe fan-out (a cheap way to amplify load against the tunnel), and the page would keep paying up to 2.5s of visible latency. A third option, SSE, was rejected as a per-connection channel to operate for a two-number display.

### D2: writer starts with the server process, gated by env
**Implemented differently than first drafted:** Astro 5.18 as installed here has no `src/instrumentation.ts` support, so the poller is armed by a module-level `ensurePresencia()` in `www/src/middleware.ts` — the first module of the standalone server graph — instead of a server-start hook. It is idempotent, does nothing unless `PRESENCIA_WRITER=1`, and is re-armed by any request; the compose healthcheck already fetches `/` every 10s, so the loop cannot starve. Alternatives considered: a separate collector container (more moving parts than two timers justify) and cron (a new host dependency). Gate default off so a half-configured deploy renders the unconfigured state instead of writing noise.

### D3: three tables, deduped by backend
`presencia_samples(instance, ts, online, max, reachable)` with `UNIQUE(instance, ts)`, `presencia_horas(instance, hour, avg, peak, coverage)` kept indefinitely, `presencia_tipica(dow, hour, p50, p75, coverage, source)`. Raw window 48h. `UNIQUE(instance, ts)` makes a second writer idempotent rather than double-counting. The rollup exists because a full-day curve from raw samples would scan the whole window on every page view.

**Correctness rule**: Java and Bedrock rows of the same `backend` are one world, already merged for the badge by `servidores.ts:100`. Fleet occupancy sums **across backends**, never across rows, or every player is counted twice.

### D4: traffic = busy time, not player-hours
A minute counts as traffic when fleet occupancy ≥ 1, so 3 friends playing 2 hours is "2 horas con tráfico". Player-hours (`Σ online × dt`) was rejected: it rewards headcount, which is the number this page has decided not to make a scoreboard. Occupancy is still stored, because the congestion level needs it.

### D5: declared baseline, learned per bucket when coverage says so
`presencia_tipica` starts seeded from a declared 7×24 schedule in `PRESENCIA_BASELINE` (same shape as the existing `DONACIONES_META` env convention) and each bucket flips to `source='observed'` once its coverage over the last 3 weeks passes a threshold. Alternative: purely observed history — rejected because it shows nothing for 2–3 weeks and a curve of the first week is mostly holes.

### D6: make `reachable` explicit in `mcstatus.ts`
Today `LiveStatus` encodes failure as `{online: false}` with `players` undefined, which is right for the badge and wrong for an integrator: a 2.5s timeout while four people are inside would integrate as an empty period. Add an explicit reachability field, keep the badge mapping as is, and let the sampler write gaps for unreachable probes.

### D7: one view-model, one component, one delegated script
`lib/presencia.ts` builds a view-model (`{estado, nivel, concurrency, edad, curva[], banda[]}`) used by the SSR render, by `GET /api/presencia`, and by `Trafico.astro`; the component takes props (`grupo`, `compacto`) and never computes anything itself. Client code is a single delegated script keyed by `data-*` attributes in the existing `[data-copiar]` style (`ServerGrid.astro:110`), so N mounts on one page share one loop and Astro's script dedup does the rest. Refresh pauses on `document.hidden`, and the updating text is deliberately **not** in an `aria-live` region — the existing `.vacio` blocks use `role="status"` precisely because they never change.

### D8: local timezone is part of the data model
Buckets are computed in the group's local zone (`PRESENCIA_TZ`, defaulting to the site's audience) rather than UTC. `donaciones.ts:38` buckets on `toISOString().slice(0,7)`; copying that here would shift the whole weekday+hour curve by hours and make "suele llenarse a las 4am" the page's advice.

### D9: endpoint and HTML caching
`/api/presencia` sends `Cache-Control: public, max-age=<poll interval>` so reload storms collapse into one read; the HTML keeps no cache directive (`cf-cache-status: DYNAMIC` confirms nothing upstream holds it).

## Risks / Trade-offs

- [Risk] The site reads as "nobody is here" and pushes a beginner away → the copy pairs the current level with the usual band ("ahora casi vacío · suele llenarse 20:00–23:00") and every non-measurement state ends with the site's existing next step, Discord.
- [Risk] Double-counting across worlds when one person hops survival → creative → accepted: dedup needs names, and names are out of scope. Bounded to one ghost player and never presented as a headcount of humans.
- [Risk] Restart or outage gap silently credited as traffic → integration ignores gaps longer than 2× the poll interval and lowers `coverage`, which the UI renders as "sin datos".
- [Risk] Writer enabled in two services → `UNIQUE(instance, ts)` plus the env gate; verify in the smoke test that both containers produce one row per tick.
- [Risk] More frequent probing loads the playit tunnel → 2 backends per minute, unchanged from the volume visitors already generate; poll interval stays configurable.
- [Risk] Adding `PRESENCIA_*` to `scripts/check-www-env.sh` REQUIRED would break existing deploys → keep them optional and degrade to the unconfigured state.
- [Trade-off] 60s granularity means a busy-hour fraction is approximate; acceptable next to the honest-gap rule.
- [Trade-off] No "N friends played today" — the privacy choice in `www-site` makes any distinct-player count impossible by design.

## Migration Plan

1. Ship the sampler and tables with `PRESENCIA_WRITER` off: page renders the unconfigured state, HTML path unchanged in behavior.
2. Enable the writer in exactly one service, confirm one row per tick per backend for ~24h, and check `coverage` on a known quiet night.
3. Load the declared baseline and mount the component on the home page; verify the badge no longer blocks the response (cold `/` should drop toward the ~0.18s cached figure).
4. Rollback: unset the writer env and drop the component include; the tables stay and cost nothing.

## Open Questions

- Retention beyond 48h raw (7 days if a "ayeron" view is ever wanted).
- Exact level thresholds for vacío/tranquilo/movido/lleno — config, not spec.
- Whether the declared baseline moves from `PRESENCIA_BASELINE` into an `/admin` editable table once the band wants to tune it.
