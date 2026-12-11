# Tasks

## 1. Instance check + event taxonomy lock

- [x] 1.1 Confirm Umami instance capabilities at `UMAMI_HOST_URL` (version, heatmaps + session replay available/enabled) and record the outcome in `design.md` Open Questions, and verify the dashboard shows the site's realtime view receiving pageviews.
- [x] 1.2 Freeze the expanded event taxonomy (`<area>-<action>` + `data-umami-event-*` props, incl. `error-404-view/exit`, `whitelist-error-view`, `discord-503-view`, `server-tab/copiar`, `donar-*`, `support-*`, `plugins-*`, `directo-*`, `legal-*`, `lightbox-*`, `faq-expand`, `video-youtube-*`) matching `specs/www-analytics-events/spec.md` and verify every planned event name appears in the taxonomy table with no free-form names.

## 2. Declarative click events (no-JS path)

- [x] 2.1 Tag Hero CTAs + header nav + footer (`hero-ver-como-entrar`, `hero-pedir-acceso`, `hero-apoyar-server`, `nav-*`, `footer-*`) with `data-umami-event` and verify page source contains the attributes and clicks fire `track` requests without delaying navigation.
- [x] 2.2 Tag landing outbounds and anchors (Discord join, minecraft.net/Java/launcher, MCOL/FreeSM/Millida, Twitch follow, `/plugins`, `/support`, legales, `#whitelist`, `#paso1`, `#donar`) and verify each tag's event name matches the taxonomy via `grep -r data-umami-event www/src`.
- [x] 2.3 Tag `/support` (portada CTAs, mundos/plugins/discord/directo links), `/plugins` (`ver-extras`, `volver`, discord, whitelist-form), and legales (`legal-pedir-acceso`, `legal-discord`) and verify via page-source grep per route.

## 3. JS-state events (tracker-guarded)

- [x] 3.1 Hook video `play`/`ended` in `VideoPlayer.astro` plus YouTube dialog open/close in `RulesFaq` with guarded `umami.track()` and verify playing `demo-primer-dia`/`demo-arbol` and opening/closing YouTube fires events and blocking the tracker throws no error.
- [x] 3.2 Hook `ServerGrid` copy buttons (edition/backend + `result`, never address string) and tab switches, `Donar` Stripe click, `Lightbox` open/nav, and `<details>` FAQ expands (support + RulesFaq) with guarded `track()`, and verify each fires with the taxonomy name and no PII in payloads.
- [x] 3.3 Track whitelist funnel (`whitelist-view` on section render, `whitelist-submit` on submit click, `whitelist-success` from `303 → /#confirmacion`, `whitelist-error-view` from 400 `SolicitudPagina` with failing field only) covering both `#whitelist` and `paso2-` instances, and verify a test submit records submit + outcome events with no nick/contacto values.
- [x] 3.4 Track `/directo` states (`directo-view` live/offline, `directo-abrir-twitch`, `directo-volver`, `directo-twitch-fallback`) and verify offline renders the empty state event while online renders live + destacados presence.

> Notas de implementación (2026-12-11): `server-tab` queda reservado en la taxonomía — el ServerGrid actual pinta todos los backends sin UI de tabs, así que solo `server-copiar` dispara eventos (edición/backend/resultado, nunca la dirección). El funnel de errores de whitelist vive en la ruta real PRG (`303 → /?error=<campos>#whitelist` pintado por `index.astro`); `SolicitudPagina` (400 vía AstroContainer) es código muerto sin importaciones, así que `whitelist-error-view` se dispara desde el render de `index.astro` con `?error=` (solo nombres de campo) y `whitelist-success` por JS al cargar `/#confirmacion`.

## 4. Error states + exclusions

- [x] 4.1 Track `404.astro` view (`error-404-view` with sanitized pathname only) and recovery clicks (`error-404-exit`: inicio, empezar, discord, plugins, support, whitelist) and verify a bogus path returns 404, renders the tracker, and fires both events.
- [x] 4.2 Track `/discord` 503 view (`discord-503-view` with `sin-invite|invalido`) and origin clicks to `/discord`, and verify a valid invite returns 302 with no tracker body while a missing invite returns 503 with the event.
- [x] 4.3 Verify exclusions return no tracker: `curl` `/admin/`, `/api/whitelist` (POST), `/api/overlay/feed`, and `/overlay/chat` (valid + invalid token) and confirm responses contain no `umami`/`UMAMI` strings, and confirm middleware 401/404 admin responses stay untracked.

## 5. Docs + metrics playbook

- [x] 5.1 Document the derived-script model + taxonomy + exclusions in `www/README.md` (canonical host form, no new vars, heatmap/replay availability from 1.1, no-IP-in-payloads rule) and verify documented var/attribute names match the code.
- [x] 5.2 Ship the metrics playbook (pages incl. 404 top paths, referrers, entry/exit, events CTR per CTA, copy rate, FAQ demand, funnels `hero → whitelist-view → submit → success` / `guia → download → whitelist` / `404-view → exit`, journeys, replay/heatmap spot-checks, error budgets for 400/503, each with a decision rule) and verify each listed metric maps to a default Umami report or a named funnel/journey to create in the dashboard.

## 6. Integration verification

- [x] 6.1 Run `astro build` + serve with prod-like env, `curl` public pages (`/`, `/support`, `/plugins`, `/directo`, `/terms-of-service`, `/privacy-policy`, bogus-404) to confirm tracker + event tags present and `/admin/`, `/api/*`, `/overlay/*`, `/discord` 302 carry no tracker, and click through key CTAs in a browser to confirm `script.js` 200 and `collect`/`track` requests.
- [x] 6.2 Confirm graceful degradation (every page incl. 404/400/503 returns its status code and renders fully with Umami host unreachable or tracker blocked, clicks throw nothing) and confirm heatmap/replay tabs show data or are documented as unavailable for this instance.
