# Proposal

## Why

The public site (`www/`) will soon have basic Umami pageview tracking (`add-umami-analytics`), but pageviews alone do not explain usage: which CTAs get clicked, where visitors go next, which outbound links convert, where they drop in the whitelist funnel, or which broken links and error states they hit. Without event-level data plus replays/heatmaps, optimization is guesswork.

## What Changes

- Keep single env source `UMAMI_HOST_URL` (+ `UMAMI_WEBSITE_ID`) in `Base.astro`; derive all tracker script URLs from the host (default `/script.js`), no hardcoded host/ID.
- Add declarative click/event tracking on relevant parts via `data-umami-event` attributes (plus `umami.track()` only where JS state is needed: video play/pause, whitelist submit success/error, Twitch embed fallback clicks, copy buttons, tabs, FAQ/details, lightbox, YouTube dialog).
- Cover current site content:
  - `/` (landing): hero CTAs (`Empezar el tutorial`, `Pedir acceso`, `Apoyar el server`), header nav, `ServerGrid` tabs per mundo + `Copiar` buttons, `Donar` Stripe outbound, Discord join, tutorial download/outbound links, in-page anchors, videos (`demo-primer-dia`, `demo-arbol`), YouTube dialog open/close, lightbox open/nav, `RulesFaq` FAQ expands, `LaunchersLibres` outbounds (MCOL, Free SM, Millida), `Directo` teaser, `PluginsTeaser`, whitelist funnel, footer links.
  - `/support`: portada CTAs, FAQ `<details>` expands, links to mundos/plugins/discord/directo/donar.
  - `/plugins`: portada CTAs (`Ver los extras`, `Volver a la guía`), anchor nav, Discord + whitelist-form links.
  - `/directo`: `Abrir en Twitch`, `Volver a la guía`, offline empty-state views, fallback links, destacados presence.
  - `/discord` shortcut (302 redirect): track origin clicks (header/footer/section links to `/discord`); the 302 itself carries no tracker, plus 503-unavailable view when invite is missing.
  - Legales (`/terms-of-service`, `/privacy-policy`): pageviews + `Pedir acceso` CTA + Discord/footer links.
- Track error states as first-class events: `404` catch-all view (with sanitized failed path, no query/PII) + recovery-link clicks (`Volver al inicio`, `Cómo empezar`, salidas a Discord/plugins/support/whitelist); whitelist `400` validation view (field-level reason, never nick/contacto values); `/discord` 503 view (missing/invalid invite); overlay-token 404 and admin-middleware 401/404 stay untracked (non-public scope).
- Explicitly exclude from tracking: `/admin/*`, `/api/*`, `/overlay/chat` (OBS browser source, token-gated) — none render `Base.astro` tracker.
- Enable/verify Umami heatmaps + session replays for the site to the extent the operator's instance (`da.chrislabs.net`) supports them (Umami ≥3.2 / Cloud Business+ or self-hosted with replay enabled); document what is automatic vs. what needs a dashboard toggle, without adding a second vendor.
- Ship a short metrics playbook (README/docs): which default Umami reports to watch (pages, referrers, events, funnels, journeys, errors) and which thresholds/roadmap decisions they drive (e.g. hero CTR, Discord outbound rate, whitelist conversion, tutorial drop-off, 404 top paths, copy-to-join rate, support FAQ demand).
- Keep admin/overlay/API untracked, tracker non-blocking (`defer`), silent when env missing, and no PII in event payloads (no nick, contacto, IP completa de servidor, passwords, tokens).

## Capabilities

### New Capabilities

- `www-analytics-events`: event-level Umami tracking for the public www site (env-derived tracker, declarative + JS events, outbound/anchor/video/funnel/error coverage, heatmap/replay enablement, metrics playbook).

### Modified Capabilities

None. `www-site` visuals/copy and `www-analytics` pageview behavior are unchanged; this change only adds event data on top.

## Impact

- Affected code: `www/src/layouts/Base.astro` (env-derived tracker only, no new vars), pages (`index`, `404`, `support`, `plugins`, `directo`, `discord.ts`, `terms-of-service`, `privacy-policy`), section components (`Hero`, `Header`, `Discord`, `Tutorial`, `RulesFaq`, `LaunchersLibres`, `Directo`, `StreamEmbed`, `DestacadosChat`, `VideoPlayer`, `Lightbox`, `ServerGrid`, `Donar`, `PluginsTeaser`, `WhitelistFormCard`, `WhitelistForm`, `SolicitudPagina`, `Footer`), `www/README.md` + `.env.example` docs touch-up, compose env docs (no new vars).
- No new npm dependencies (Umami `data-*` attributes + `umami.track()` global from the existing script tag).
- External dependency: Umami instance version/capabilities at `UMAMI_HOST_URL` (heatmaps/replays depend on instance plan/version); graceful degradation if unsupported.
- Risk: event-name sprawl → mitigated by a fixed naming convention (`<area>-<action>`, e.g. `hero-pedir-whitelist`) documented in design + spec; server IPs stay out of payloads (edition/backend only); ad-blockers undercount (accepted, same as pageviews).
