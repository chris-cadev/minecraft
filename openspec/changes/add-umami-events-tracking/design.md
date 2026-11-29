# Design

## Context

See `proposal.md` for motivation. Current state: `www/src/layouts/Base.astro` already renders `<script defer src="<HOST>/script.js" data-website-id="<ID>">` server-side from `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID`, silent when unset; `AdminBase.astro` is tag-free. Pages are SSR (`output: 'server'`), so env is read per request. Interactive surface spans `Hero`, `Header`, `Directo`/`StreamEmbed`, `Discord`, `Tutorial` (outbound downloads + anchors), `VideoPlayer` (click-to-play wrapper), `PluginsTeaser`, `WhitelistForm`/`WhitelistFormCard` (POST to `/api/whitelist`), `Footer`. Umami v2+ supports declarative `data-umami-event` + `umami.track(event, data)`; heatmaps/replays are instance capabilities (Umami ≥3.2 / Cloud Business+ or self-hosted with replay enabled) fed by the same tracker — no second script vendor in this change.

## Goals / Non-Goals

**Goals:**
- One env host derives every tracker URL; event tags degrade silently when tracker absent/blocked.
- Stable, small event taxonomy covering clicks, outbound, video, and whitelist funnel.
- Heatmaps/replays verified against `da.chrislabs.net` and documented (what is automatic vs. dashboard toggle).
- Actionable metrics playbook so the operator knows what to watch weekly.

**Non-Goals:**
- No second analytics vendor (e.g. Clarity/PostHog) — if replays are unavailable on this instance, document it and defer vendor choice to a later change.
- No cookie banner, no DNT handling (Umami cookieless default, same posture as pageview change).
- No `PUBLIC_`-env migration, no visual/copy changes, no PII in payloads.

## Decisions

1. **Single host env, derive `/script.js`; strip trailing `/` at render. No new env vars.**
   Rationale: `add-umami-analytics` already established `UMAMI_HOST_URL` as canonical host; additional scripts (if the instance ever needs a renamed tracker path) derive from it. Keeps compose/local wiring unchanged.
   Alternative: per-script env vars — rejected, multiplies misconfiguration surface.

2. **Prefer `data-umami-event` attributes; use `umami.track()` only for JS-observed state.**
   Rationale: declarative attributes survive SSR, need no JS, and are Umami-docs default. `umami.track()` only where the DOM alone cannot know the outcome: video `play`/`ended`, whitelist submit/success/error, directo fallback clicks. Every `track()` call guarded (`typeof umami !== 'undefined'` + try/catch) so ad-blockers never throw.
   Alternative: all-JS tracking layer — rejected, more code, breaks without JS.

3. **Fixed taxonomy `<area>-<action>` with `data-umami-event-*` props for destination.**
   Rationale: prevents sprawl; dashboard filters stay readable. Examples: `hero-empezar-paso1`, `hero-pedir-whitelist`, `nav-<dest>`, `discord-join` (+`destination`), `tutorial-download-minecraft`, `tutorial-download-java`, `tutorial-launcher-alt`, `video-play` (+`video`), `directo-ver`, `directo-twitch-follow`, `directo-twitch-fallback`, `plugins-ver-guia`, `whitelist-view`, `whitelist-submit`, `whitelist-success`, `whitelist-error` (+`reason`), `footer-<dest>`. Full table lives in tasks/spec; design freezes the pattern, not every string.
   Alternative: free-form names per component — rejected, unqueryable after a month.

4. **Whitelist funnel tracked at three points: section view, submit click, rendered outcome.**
   Rationale: the form POSTs to `/api/whitelist` (full navigation, not fetch); JS `submit` fires `whitelist-submit`, while success/error is recorded from the rendered outcome (confirmation anchor/page or 400 page with field errors). Covers drop-off even when JS dies mid-POST.
   Alternative: server-side collect API call — rejected, duplicates client pipeline and risks double-counting.

5. **Video hooks inside existing `VideoPlayer` progressive-enhancement script.**
   Rationale: `play`/`pause`/`ended` listeners already exist per instance; adding a guarded `track('video-play'/'video-replay')` there is ~5 lines and respects the no-controls-without-JS contract.
   Alternative: `data-umami-event` on the generated button — rejected, button is created by JS after paint, attribute timing is fragile.

6. **Heatmaps/replays: no extra site code; verify + document.**
   Rationale: on supported instances both feed off the same `script.js` capture; the work is dashboard-side (enable site, confirm snapshot capture, note retention/plan limits). If `da.chrislabs.net` runs an older build or plan without them, docs record the gap and pageviews/events still deliver value.
   Alternative: bundle a replay vendor now — rejected, scope creep before knowing instance capability.

7. **Metrics playbook as docs, not code.**
   Rationale: the user asked "qué métricas mirar para optimizar". Ship a short README section + optional Umami Board/funnel definitions: traffic (pages, referrers, entry/exit), engagement (events above, CTR per CTA), funnel (`hero → whitelist-view → submit → success`), journey (tutorial steps → download → whitelist), retention/replay spot-checks. Each metric gets a decision rule (e.g. hero CTR < X → rewrite CTA; Discord outbound high but whitelist low → friction in form).

## Risks / Trade-offs

- [Risk] Instance lacks replays/heatmaps (version/plan) → silent gap. Mitigation: first implementation task checks instance version + dashboard toggles; docs state availability explicitly.
- [Risk] Custom `TRACKER_SCRIPT_NAME` on the instance → `/script.js` 404s. Mitigation: reuse verify-with-network-tab task from pageview change; note path assumption in README.
- [Risk] POST-redirect loses in-flight JS events (whitelist submit). Mitigation: keep `submit`-click event fire-and-forget (Umami beacons on unload) + authoritative success/error from outcome render.
- [Risk] Event-name drift across components. Mitigation: single taxonomy table in spec + grep-based verification task (`data-umami-event` values vs. allowed list).
- [Risk] Ad-blockers undercount. Accepted: same posture as pageviews; no proxy planned.

## Migration Plan

- Deploy: merge, keep existing `UMAMI_HOST_URL`/`UMAMI_WEBSITE_ID` compose env (no new vars); `compose up -d`.
- Verify: `curl` page source shows tracker + `data-umami-event` tags; browser network shows `script.js` 200 + `collect`/`track` calls on clicks; Umami realtime dashboard shows events; heatmap/replay tabs show data or documented-unavailable.
- Rollback: unset env → all tags silent (attributes inert without tracker); or revert commit — no DB migration, SQLite volume untouched.

## Open Questions

- None blocking. Implementation verifies at runtime: (a) Umami version/plan at `da.chrislabs.net` for heatmap/replay availability; (b) exact whitelist success/error render path (anchor `:target` vs. redirect vs. 400 page) to place outcome events.
