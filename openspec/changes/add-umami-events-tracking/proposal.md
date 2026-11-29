# Proposal

## Why

The public site (`www/`) will soon have basic Umami pageview tracking (`add-umami-analytics`), but pageviews alone do not explain usage: which CTAs get clicked, where visitors go next, which outbound links convert, or where they drop in the whitelist funnel. Without event-level data plus replays/heatmaps, optimization is guesswork.

## What Changes

- Keep single env source `UMAMI_HOST_URL` (+ `UMAMI_WEBSITE_ID`) in `Base.astro`; derive all tracker script URLs from the host (default `/script.js`), no hardcoded host/ID.
- Add declarative click/event tracking on relevant parts via `data-umami-event` attributes (plus `umami.track()` only where JS state is needed: video play/pause, whitelist submit success/error, Twitch embed fallback clicks).
- Cover: hero CTAs (`Empezar por el paso 1`, `Pedir whitelist`), header nav, Discord outbound join, tutorial download/outbound links (minecraft.net, adoptium, launcher), in-page anchors (`#whitelist`, `#paso1`), video plays (`demo-primer-dia`), directo (`/directo`, Twitch follow), plugins teaser (`/plugins`), whitelist funnel (view → submit → success/error), footer links.
- Enable/verify Umami heatmaps + session replays for the site to the extent the operator's instance (`da.chrislabs.net`) supports them (Umami ≥3.2 / Cloud Business+ or self-hosted with replay enabled); document what is automatic vs. what needs a dashboard toggle, without adding a second vendor.
- Ship a short metrics playbook (README/docs): which default Umami reports to watch (pages, referrers, events, funnels, journeys) and which thresholds/roadmap decisions they drive (e.g. hero CTA CTR, Discord outbound rate, whitelist conversion, tutorial drop-off).
- Keep admin (`/admin/`) untracked, tracker non-blocking (`defer`), silent when env missing, and no PII in event payloads.

## Capabilities

### New Capabilities

- `www-analytics-events`: event-level Umami tracking for the public www site (env-derived tracker, declarative + JS events, outbound/anchor/video/funnel coverage, heatmap/replay enablement, metrics playbook).

### Modified Capabilities

None. `www-site` visuals/copy and `www-analytics` pageview behavior are unchanged; this change only adds event data on top.

## Impact

- Affected code: `www/src/layouts/Base.astro` (env-derived tracker only, no new vars), section components (`Hero`, `Header`, `Discord`, `Tutorial`, `Directo`, `StreamEmbed`, `VideoPlayer`, `PluginsTeaser`, `WhitelistFormCard`, `Footer`), `www/README.md` + `.env.example` docs touch-up, compose env docs (no new vars).
- No new npm dependencies (Umami `data-*` attributes + `umami.track()` global from the existing script tag).
- External dependency: Umami instance version/capabilities at `UMAMI_HOST_URL` (heatmaps/replays depend on instance plan/version); graceful degradation if unsupported.
- Risk: event-name sprawl → mitigated by a fixed naming convention (`<area>-<action>`, e.g. `hero-pedir-whitelist`) documented in design + spec; ad-blockers undercount (accepted, same as pageviews).
