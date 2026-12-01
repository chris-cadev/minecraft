# Proposal

## Why

The "Nuestros mundos" badge is a photograph: the ping runs once per HTTP request and the browser never asks again, so a friend joining while a visitor reads the tutorial changes nothing on the page. Verified against production: the ping itself works (live `0/20` and `1/20` match a direct SLP query to both worlds) and Cloudflare does not cache the HTML (`cf-cache-status: DYNAMIC`), so the gap is entirely client-side plus the missing answer to the beginner's real question — *¿a qué hora hay banda?*

The same fix also removes a user-visible cost: the home page currently blocks on the ping, measured at 2.69s on a cold request versus 0.18s once the 30s cache answers.

## What Changes

- A single background presence poller samples every configured world through the existing `mcstatus` path and appends samples to the shared SQLite DB; the home page and a JSON endpoint read the newest sample instead of pinging inside the request.
- The live badge self-updates while the page stays open (client polling, the pattern already used in `overlay/chat.astro`), shows its own freshness, and never re-announces itself to screen readers.
- A new **reusable component** renders a Google-Maps-style view of a world group: current level ("casi vacío / tranquilo / movido / lleno") plus the typical band for the same weekday and hour, with a documented state model that separates "quiet" from "not measured" from "unreachable".
- The "usual" baseline is **declared in config first** and flips per weekday+hour bucket to observed p50/p75 once that bucket's coverage crosses a threshold, so the feature is useful on deploy day instead of in a month.
- Out of scope on purpose: player names, UUIDs, player heads, skin reads, third-party head/avatar APIs, and any presence source that needs RCON credentials in the public container. Presence is aggregate-only.
- No new server-side installs: no plugin, no `server.properties` edit, no new secret in `www`.

## Capabilities

### New Capabilities

- `server-presence`: sampling how many players are in each world, persisting raw samples and hourly rollups with a coverage signal, deriving the typical weekday+hour band (declared or observed), and exposing both in a form the site can render without ever naming a player.

### Modified Capabilities

- `www-site`: "Live server status on cards" changes from a request-time ping to rendering the newest persisted sample, distinguishing unreachable from empty, updating in place while open, and stating freshness. New requirement for the reusable traffic component and its empty/no-data states.

## Impact

- **Code**: `www/src/lib/mcstatus.ts` (distinguish unreachable from empty), new `www/src/lib/presencia.ts` (poller + rollup + baseline, same one-writer-per-process guard as `twitch-chat.ts`), `www/src/lib/db.ts` (new tables plus the existing light-migration style), new `www/src/components/Trafico.astro`, `www/src/components/ServerGrid.astro` (renders from samples, mounts the reusable component), `www/src/pages/index.astro` (no request-time ping), new `www/src/pages/api/presencia.ts`, `www/test/*.test.mjs`.
- **Config/deploy**: a gate so exactly one container runs the poller (the compose already has `PUBLIC_ONLY` for "who does background work"); retention rule for samples.
- **Data**: raw samples kept short (~48h), hourly rollups kept; a day of downtime lowers coverage rather than silently reading as "nobody plays".
- **Untouched**: RCON and the applier, whitelist flows, donations and Stripe, server instance scripts.
