# Design

## Context

See `proposal.md` for motivation. Current state: `www/src/layouts/Base.astro` reads `UMAMI_HOST_URL` / `UMAMI_WEBSITE_ID` from `astro:env/server`, normalizes a trailing slash, and renders only `${umamiHost}/script.js` when both are set. `docker-compose.yml` already interpolates both vars into the `www` service only (`admin`/`applier` never receive them), and `docker-compose.labserv001.yml` documents them as optional. The labserv001 deployment (`~/services/net.chrislabs/mc/www`, deployed via `mise run www:deploy` with `scripts/check-www-env.sh` env-check) currently has no `UMAMI_*` values, so production has no tracking at all. The operator's Umami panel snippet pairs `script.js` with `recorder.js` (session replay, Umami ≥ 2.17 with the replay feature). Decisions confirmed with the user: the recorder ships gated by the same two env vars (no third variable), and `/privacy-policy` must disclose session recording.

## Goals / Non-Goals

**Goals:**
- One code change point (`Base.astro`) deriving both tracker URLs from the same env values.
- Tracking actually live on `mc.chrislabs.net` after this change, verifiable from outside (`curl` + Umami realtime).
- Privacy disclosure that matches what the recorder really captures, in the page's existing Spanish tone.

**Non-Goals:**
- Custom event tracking (`data-umami-event`, `umami.track()`) — owned by the in-flight `add-umami-events-tracking` change; this change only corrects its assumption that replays ride on `script.js` alone.
- Heatmap configuration, retention limits, or dashboard-side settings beyond turning the site on for replay when the instance requires it.
- Any change to `admin`, `api`, `overlay` behavior or to compose file structure (vars are already wired).

## Decisions

1. **Same gate, second derived URL** — render `${umamiHost}/recorder.js` with the same `data-website-id` inside the existing `umamiEnabled` block. Alternative considered: a dedicated `UMAMI_RECORDER=1` flag to allow pageviews without recording on some environments; rejected per user decision — the env-based site split (local unset → nothing) already covers the need and keeps "no new vars" (same stance as `add-umami-events-tracking`).
2. **Tag order and `defer`** — `script.js` first, `recorder.js` second, both `defer`. Deferred scripts execute in document order after parsing, so the recorder initializes after the core tracker; no inline script, no `async`, keeping first paint untouched. Alternative: `async` on the recorder; rejected — it could execute before the tracker it depends on.
3. **URL derivation stays inside the existing normalization** — reuse `umamiHost` (trimmed, trailing-slash-stripped) rather than a new `UMAMI_RECORDER_URL` var; one canonical host form documented in README already (`https://da.chrislabs.net`).
4. **Server-side enablement, zero compose changes** — append the two values to `.env` at `~/services/net.chrislabs/mc/www` (0600, host-only, never committed), then build/push and `mise run www:deploy`. The compose interpolation and `check-www-env.sh` treat `UMAMI_*` as optional, so no script edits. Website UUID lives only in the server env file and deployment docs.
5. **Privacy copy describes the recorder honestly and conditionally** — update the "Automáticos → Analítica y directos" bullet and the "Umami → Analítica condicional" article in `privacy-policy.astro` to say that, when analytics is configured, anonymous session recordings (mouse, scroll, clicks) may be captured, that passwords/hidden fields are not recorded, and that the recorder is silent locally. No consent banner (Umami is cookieless and the site's stance stays privacy-friendly).
6. **Verify sensitive-field capture at implementation, not by assumption** — inspect a real replay of the whitelist form (nick, contacto) in the Umami dashboard. If visible text inputs are captured unmasked, apply the recorder's supported masking on those fields (attribute/class per instance docs) or, as last resort, restrict the recorder from rendering on that section — this fallback keeps the spec's "no PII intentionally captured" true. **Outcome (2026-12-01): resolved without code changes.** The instance config endpoint reports `maskLevel:"moderate"`, `sampleRate:0.15`, replay+heatmap enabled, and `recorder.js` initializes rrweb with `maskAllInputs:true` at moderate level — all visible text inputs (nick, contacto) are masked in snapshots. Sentinel-value test against production confirmed no plaintext values in any upload.

## Risks / Trade-offs

- [Recorder captures form text (nick/contacto) in replays] → verify a real session in the dashboard (Decision 6); mask inputs or scope the tag down before calling production done.
- [Instance lacks `/recorder.js` (older build or feature off)] → tag is `defer` + fail-silent; page still 200 with pageviews working. Implementation checks `curl -I https://da.chrislabs.net/recorder.js` and the dashboard toggle.
- [Ad-blockers strip both tags → undercount] → accepted, same as pageviews already.
- [Two changes touch `Base.astro` (`add-umami-events-tracking` pending)] → both add content inside the same `umamiEnabled` block; apply either order works, conflict surface is one line.
- [Env set but container not recreated] → deploy step includes `up -d www` and a post-deploy `curl` assertion, so the gap is caught immediately.

## Migration Plan

1. Land code (`Base.astro`, `privacy-policy.astro`, docs) → `mise run www:build && mise run www:push`.
2. On labserv001: add `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID` to the target `.env` (0600) → `mise run www:deploy` (env-check + pull + `up -d www www_cloudflare`).
3. Verify: `curl -s https://mc.chrislabs.net/ | grep` both tags; `curl -I` the recorder path; `/admin/` and `/api/*` carry no tags; Umami realtime shows pageviews and a replay appears for a manual visit.
4. Rollback: remove the two vars from the server `.env` + `docker compose up -d www` → tags disappear without any rebuild; code itself is inert without env.

## Open Questions

- ~~Whether the instance needs the replay toggle switched on per-site in the Umami dashboard~~ — resolved at apply time (2026-12-01): `GET /api/websites/<id>/recorder` returns 200 in production, so replay capture is active for the site; `POST /api/send` returns 200 with the tracker running (pageviews landing).
