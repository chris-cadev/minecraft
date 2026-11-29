# Tasks

## 1. Instance check + event taxonomy lock

- [ ] 1.1 Confirm Umami instance capabilities at `UMAMI_HOST_URL` (version, heatmaps + session replay available/enabled) and record the outcome in `design.md` Open Questions, and verify the dashboard shows the site's realtime view receiving pageviews.
- [ ] 1.2 Freeze the event taxonomy (`<area>-<action>` + `data-umami-event-*` props) matching `specs/www-analytics-events/spec.md` and verify every planned event name appears in the taxonomy table with no free-form names.

## 2. Declarative click events (no-JS path)

- [ ] 2.1 Tag Hero CTAs + header nav (`hero-empezar-paso1`, `hero-pedir-whitelist`, `nav-*`) with `data-umami-event` and verify page source contains the attributes and clicks fire `track` requests without delaying navigation.
- [ ] 2.2 Tag Discord join, tutorial downloads/outbounds (minecraft.net, adoptium, launcher-alt), in-page anchors (`#whitelist`, `#paso1`), directo links (`directo-ver`, `directo-twitch-follow`), plugins teaser, and footer links, and verify each tag's event name matches the taxonomy via `grep -r data-umami-event www/src`.

## 3. JS-state events (tracker-guarded)

- [ ] 3.1 Hook video `play`/`ended` in `VideoPlayer.astro` script with guarded `umami.track('video-play'/'video-replay', {video})` and verify playing `demo-primer-dia` fires the event and blocking the tracker throws no error.
- [ ] 3.2 Track whitelist funnel (`whitelist-view` on section render, `whitelist-submit` on submit click, `whitelist-success`/`whitelist-error` from the rendered outcome with `reason`, never nick/contact) covering both `#whitelist` and `paso2-` instances, and verify a test submit records submit + outcome events with no PII in payloads.
- [ ] 3.3 Track directo Twitch fallback clicks (`directo-twitch-fallback` with channel) and verify the event fires when the embed is blocked/missing.

## 4. Docs + metrics playbook

- [ ] 4.1 Document the derived-script model + taxonomy in `www/README.md` (canonical host form, no new vars, heatmap/replay availability from 1.1) and verify documented var/attribute names match the code.
- [ ] 4.2 Ship the metrics playbook (pages, referrers, entry/exit, events CTR per CTA, funnel `hero → whitelist-view → submit → success`, journey tutorial → download → whitelist, replay/heatmap spot-checks, each with a decision rule) and verify each listed metric maps to a default Umami report or a named funnel/journey to create in the dashboard.

## 5. Integration verification

- [ ] 5.1 Run `astro build` + serve with prod-like env, `curl` public pages to confirm tracker + event tags present, click through key CTAs in a browser to confirm `script.js` 200 and `collect`/`track` requests, and confirm `/admin/` source has no tracker.
- [ ] 5.2 Confirm graceful degradation (page returns 200 and renders fully with Umami host unreachable or tracker blocked, clicks throw nothing) and confirm heatmap/replay tabs show data or are documented as unavailable for this instance.
