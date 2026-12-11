# Design

## Context

See `proposal.md` for motivation. Current state: `www/src/layouts/Base.astro` already renders `<script defer src="<HOST>/script.js" data-website-id="<ID>">` server-side from `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID` (now via `astro:env/server`), silent when unset; `AdminBase.astro` is tag-free. Pages are SSR (`output: 'server'`), so env is read per request. Current public surface: `/` (Hero with optional `donarVisible`, ServerGrid tabs + copy, Donar/Stripe, Discord, Tutorial, RulesFaq with videos + YouTube dialog, LaunchersLibres, Directo teaser, PluginsTeaser, WhitelistForm), `/support` (portada + FAQ `<details>`), `/plugins` (portada + anchors), `/directo` (live/offline + DestacadosChat), `/discord` (302 redirect or 503 page), `/terms-of-service`, `/privacy-policy`, `404.astro` (recovery links), `SolicitudPagina` (whitelist 400). Excluded by construction: `/admin/*`, `/api/*`, `/overlay/chat` (OBS, token-gated, no `Base.astro`). Umami v2+ supports declarative `data-umami-event` + `umami.track(event, data)`; heatmaps/replays are instance capabilities (Umami ≥3.2 / Cloud Business+ or self-hosted with replay enabled) fed by the same tracker — no second script vendor in this change.

## Goals / Non-Goals

**Goals:**
- One env host derives every tracker URL; event tags degrade silently when tracker absent/blocked.
- Stable, small event taxonomy covering clicks, outbound, video, lightbox, FAQ, tabs/copy, donar, whitelist funnel, and error states.
- 404/400/503 visible as events with recovery attribution; redirect and excluded scopes handled honestly.
- Heatmaps/replays verified against `da.chrislabs.net` and documented (what is automatic vs. dashboard toggle).
- Actionable metrics playbook so the operator knows what to watch weekly.

**Non-Goals:**
- No second analytics vendor (e.g. Clarity/PostHog) — if replays are unavailable on this instance, document it and defer vendor choice to a later change.
- No cookie banner, no DNT handling (Umami cookieless default, same posture as pageview change).
- No `PUBLIC_`-env migration, no visual/copy changes, no PII in payloads (no nick/contacto, no full `host:puerto`, no tokens).

## Decisions

1. **Single host env, derive `/script.js`; strip trailing `/` at render. No new env vars.**
   Rationale: `add-umami-analytics` already established `UMAMI_HOST_URL` as canonical host; additional scripts (if the instance ever needs a renamed tracker path) derive from it. Keeps compose/local wiring unchanged.
   Alternative: per-script env vars — rejected, multiplies misconfiguration surface.

2. **Prefer `data-umami-event` attributes; use `umami.track()` only for JS-observed state.**
   Rationale: declarative attributes survive SSR, need no JS, and are Umami-docs default. `umami.track()` only where the DOM alone cannot know the outcome: video `play`/`ended`, YouTube dialog open/close, lightbox open/nav, `<details>` expands, tab switches, copy result, whitelist submit/success/error, 404/400/503 views. Every `track()` call guarded (`typeof umami !== 'undefined'` + try/catch) so ad-blockers never throw.
   Alternative: all-JS tracking layer — rejected, more code, breaks without JS.

3. **Fixed taxonomy `<area>-<action>` with `data-umami-event-*` props for destination.**
   Rationale: prevents sprawl; dashboard filters stay readable. Landing: `hero-ver-como-entrar`, `hero-pedir-acceso`, `hero-apoyar-server`, `nav-<dest>`, `server-tab` (+`backend`), `server-copiar` (+`edition`, `result`), `donar-stripe-click`, `discord-join`, `tutorial-download-minecraft/java`, `launchers-<mcol|freesm|millida>`, `video-play` (+`video`), `video-youtube-open/close`, `lightbox-open/nav`, `faq-expand` (+`pregunta`), `directo-ver`, `directo-twitch-follow/fallback`, `plugins-ver-guia`. Support: `support-goto-guia`, `support-volver`, `support-faq-expand`. Plugins: `plugins-ver-extras`, `plugins-volver`, `plugins-discord`, `plugins-whitelist-form`. Directo: `directo-view` (+`state`), `directo-abrir-twitch`, `directo-volver`. Legales: `legal-pedir-acceso`, `legal-discord`. Errors: `error-404-view` (+sanitized `path`), `error-404-exit` (+`destino`), `whitelist-error-view` (+`campo`), `discord-503-view` (+`reason`). Full table lives in tasks/spec; design freezes the pattern, not every string.
   Alternative: free-form names per component — rejected, unqueryable after a month.

4. **Whitelist funnel tracked at three points: section view, submit click, rendered outcome.**
   Rationale: the form POSTs to `/api/whitelist` (full navigation, not fetch); JS `submit` fires `whitelist-submit`, while success (`303` → `/#confirmacion`) and validation error (400 `SolicitudPagina`) are recorded from the rendered outcome with field-level reason only. Covers drop-off even when JS dies mid-POST.
   Alternative: server-side collect API call — rejected, duplicates client pipeline and risks double-counting.

5. **Redirect and excluded scopes handled explicitly, not by accident.**
   Rationale: `/discord` 302 carries no HTML so no tracker can fire — attribution comes from origin clicks to `/discord` (tagged `goto-discord`/`discord-join`). `/overlay/chat`, `/api/*`, `/admin/*` never render `Base.astro` (overlay is raw HTML for OBS; admin/API are JSON or authed), so exclusion is structural, verified by `curl` showing no tracker string.
   Alternative: inject tracker into overlay/API responses — rejected, pollutes OBS source and API payloads.

6. **Error views tracked from render, paths sanitized.**
   Rationale: `404.astro` sets `Astro.response.status = 404` and renders recovery links — the view event fires on render with `location.pathname` only (strip query/hash to avoid leaking tokens or nicks typed in URLs). 400 page event carries only the failing field name. 503 page carries only the reason enum. Recovery clicks are plain `data-umami-event` tags, so even if the view beacon is blocked, click-through still shows which exit works.
   Alternative: rely on Umami pageviews for errors — rejected, pathname-only pageviews don't distinguish recovery choices or validation reasons.

7. **Video/lightbox/FAQ hooks inside existing progressive-enhancement scripts.**
   Rationale: `VideoPlayer`, `RulesFaq` dialog script, `Lightbox`, `ServerGrid` copy script, and `<details>` toggles already listen per instance; adding a guarded `track()` there is a few lines each and respects the no-JS contract (no-JS users simply generate no events, pageviews still count via SSR tag).
   Alternative: `data-umami-event` on JS-generated buttons — rejected, attribute timing is fragile for generated DOM.

8. **Copy payloads exclude the address string; server identity only.**
   Rationale: the site treats addresses as semi-private (DM-only for some mundos). `server-copiar` records edition/backend + copy result, never `host:puerto`, so the dashboard can't leak infra if shared.
   Alternative: include full address for debugging — rejected, privacy over convenience; debugging uses server logs.

9. **Heatmaps/replays: no extra site code; verify + document.**
   Rationale: on supported instances both feed off the same `script.js` capture; the work is dashboard-side (enable site, confirm snapshot capture, note retention/plan limits). If `da.chrislabs.net` runs an older build or plan without them, docs record the gap and pageviews/events still deliver value.
   Alternative: bundle a replay vendor now — rejected, scope creep before knowing instance capability.

10. **Metrics playbook as docs, not code.**
    Rationale: the user asked "qué métricas mirar para optimizar". Ship a short README section + optional Umami Board/funnel definitions: traffic (pages incl. `/support`, `/plugins`, `/directo`, legales, 404 top paths; referrers; entry/exit), engagement (events above, CTR per CTA, copy rate, FAQ demand, video completion proxy), funnels (`hero → whitelist-view → submit → success`, `guia → download → whitelist`, `404-view → exit`), journey (guia steps → download → whitelist; support → discord), errors (404 volume by path, 400 rate by field, 503 occurrences). Each metric gets a decision rule (e.g. hero CTR < X → rewrite CTA; 404 spike on a path → add redirect/alias; `contacto` errors high → clarify help text; copy high but whitelist low → friction in form).

## Risks / Trade-offs

- [Risk] Instance lacks replays/heatmaps (version/plan) → silent gap. Mitigation: first implementation task checks instance version + dashboard toggles; docs state availability explicitly.
- [Risk] Custom `TRACKER_SCRIPT_NAME` on the instance → `/script.js` 404s. Mitigation: reuse verify-with-network-tab task from pageview change; note path assumption in README.
- [Risk] POST-redirect loses in-flight JS events (whitelist submit, discord redirect). Mitigation: keep `submit`/origin-click event fire-and-forget (Umami beacons on unload) + authoritative success/error/outcome from rendered pages.
- [Risk] 404 path contains user-typed PII (e.g. `/Lucia_7`). Mitigation: never send raw URL — send route-normalized identifier (`404` + link-exit only) or strip to pathname allowlist; spec forbids query/hash.
- [Risk] Event-name drift across 8+ pages. Mitigation: single taxonomy table in spec + grep-based verification task (`data-umami-event` values vs. allowed list).
- [Risk] Ad-blockers undercount. Accepted: same posture as pageviews; no proxy planned.

## Migration Plan

- Deploy: merge, keep existing `UMAMI_HOST_URL`/`UMAMI_WEBSITE_ID` compose env (no new vars); `compose up -d`.
- Verify: `curl` page source shows tracker + `data-umami-event` tags on `/`, `/support`, `/plugins`, `/directo`, `404`, legales; `curl` shows NO tracker on `/admin/`, `/api/whitelist` (POST), `/overlay/chat`, `/discord` 302 body; browser network shows `script.js` 200 + `collect`/`track` calls on clicks (incl. copy, tabs, FAQ, video, lightbox, 404 exits); Umami realtime dashboard shows events; heatmap/replay tabs show data or documented-unavailable.
- Rollback: unset env → all tags silent (attributes inert without tracker); or revert commit — no DB migration, SQLite volume untouched.

## Open Questions

- None blocking. Implementation verifies at runtime: (a) Umami version/plan at `da.chrislabs.net` for heatmap/replay availability — **resolved 2026-12-11**: instance reachable (`/api/heartbeat` ok), `script.js` + `recorder.js` return 200, `GET /api/websites/<id>/recorder` returns 200 (replay capture active), prior finding stands (`maskLevel:"moderate"`, `sampleRate:0.15`, `maskAllInputs:true` — whitelist nick/contacto masked); production `mc.chrislabs.net/` renders both tags and realtime receives pageviews per the pageview change; heatmaps feed off the same tracker with no extra site code. (b) exact whitelist success/error render path (anchor `:target` vs. redirect vs. 400) — resolved at implementation: live path is PRG 303 (`/#confirmacion` éxito, `/?error=<campos>&<valores>#whitelist` error pintado por el GET de `index.astro`); `SolicitudPagina` (400 vía AstroContainer) quedó como código muerto sin importaciones — `whitelist-error-view` se dispara desde el render de `index.astro` con `?error=`, y `whitelist-success` desde `/#confirmacion` por JS al cargar, ambos sin valores PII (solo nombres de campo).

## Taxonomía congelada (task 1.2, 2026-12-11)

Convención `<area>-<acción>` + props `data-umami-event-*`. Sin nombres libres: todo clic/trackeado usa una fila de esta tabla. `server-tab` queda reservada (el ServerGrid actual pinta todos los backends sin tabs; si vuelve UI de tabs la usa sin renombrar).

| Área | Evento | Props | Dónde |
|---|---|---|---|
| hero | `hero-pedir-acceso` | — | Hero CTA → `#whitelist` |
| hero | `hero-ver-como-entrar` | — | Hero CTA → `#paso1` |
| hero | `hero-apoyar-server` | — | Hero CTA → `#donar` (solo si `donarVisible`) |
| hero | `hero-atajo` | `destino` | Atajos móvil (paso1, videos, servidores, whitelist, discord, faq) |
| hero | `hero-discord` | — | Ayuda Hero → `#discord` |
| nav | `nav-inicio|empezar|servidores|discord|videos|plugins|directo|whitelist` | — | Header (marca + 7 enlaces) |
| footer | `footer-normas|como-entrar|discord|plugins|support|privacidad|terminos` | — | Footer (7 enlaces) |
| discord | `discord-join` | `origen=landing\|donar\|plugins\|support\|…` | Toda salida a `/discord` |
| tutorial | `tutorial-download-minecraft` | — | minecraft.net (paso 1, ×2 mismo evento) |
| tutorial | `tutorial-download-java` | — | adoptium.net (ayuda) |
| tutorial | `tutorial-launchers-gratis` | — | `/ayuda#launchers-gratis` (paso 1, ×3) |
| tutorial | `tutorial-bonito` | — | `/bonito` (paso 1) |
| tutorial | `tutorial-ayuda-java` | — | `/ayuda#java` (paso 1) |
| tutorial | `tutorial-ayuda-errores` | — | `/ayuda#errores` (paso 3) y nota 404 |
| launchers | `launchers-mcol|freesm|millida` | — | MCOL, FreeSM, Millida (ayuda) |
| ayuda | `ayuda-launchers|java|errores|volver` | — | Portada ayuda (3 anchors + volver) |
| ayuda | `ayuda-launchers|java|errores|volver` | — | Portada ayuda (3 anchors + volver) |
| video | `video-play` | `video=demo-primer-dia\|demo-arbol` | `VideoPlayer` play |
| video | `video-youtube-open` / `video-youtube-close` | — | Diálogo YouTube RulesFaq |
| video | `video-youtube-play` | `video=<youtubeId>` | Fachada `VideoYoutube` → embed |
| lightbox | `lightbox-open` | `imagen=<alt o pie, ≤80>` | Abrir captura ampliada |
| lightbox | `lightbox-nav` | `direccion=anterior\|siguiente` | Flechas / teclado |
| faq | `faq-expand` | `pregunta=<id>` | `<details>` RulesFaq (6 ids) |
| directo | `directo-ver` | — | Teaser landing → `/directo` |
| directo | `directo-twitch-follow` | — | Teaser → seguir en Twitch |
| server | `server-copiar` | `edition, backend, result=copiado\|manual` | Copiar ServerGrid + EntradaRapida (nunca la dirección) |
| server | `server-tab` | `backend` | RESERVADA (sin UI de tabs) |
| donar | `donar-view` | `mes, meta` | Render sección (landing + `/donar`) |
| donar | `donar-abrir` | `mes` | Abrir diálogo (landing) |
| donar | `donar-volver` | — | `/donar` → `/#donar` |
| donar | `donar-stripe-click` | `mes` | Submit a Stripe (landing + `/donar`) |
| whitelist | `whitelist-view` | `instancia=principal\|paso2` | Render sección/tarjeta |
| whitelist | `whitelist-submit` | `instancia` | Click submit (ambas instancias) |
| whitelist | `whitelist-goto-form` | `origen` | Enlaces a `#whitelist` fuera del hero |
| whitelist | `whitelist-success` | — | JS al cargar `/#confirmacion` |
| whitelist | `whitelist-error-view` | `campo=<lista>` | Render `index` con `?error=` (solo campos) |
| support | `support-guia` / `support-volver` | — | Portada → `/#paso1`, `/` |
| support | `support-mundos\|paso1\|plugins\|discord\|directo\|whitelist` | — | Enlaces en secciones |
| support | `support-faq-expand` | `pregunta=<id>` | `<details>` (6 ids) |
| plugins | `plugins-ver-extras` / `plugins-volver` | — | Portada → `#extras`, `/` |
| plugins | `plugins-ver-guia` | — | Teaser landing → `/plugins` |
| plugins | `plugins-discord` / `plugins-whitelist-form` | — | → `/#discord`, `/#whitelist` |
| directo | `directo-view` | `state=live\|offline` | Render página |
| directo | `directo-abrir-twitch` | — | → Twitch (barra) |
| directo | `directo-volver` | — | → `/` (barra + offline) |
| directo | `directo-twitch-fallback` | — | Rescates embed/noscript |
| directo | `directo-discord` | — | Offline → `/#discord` |
| legal | `legal-pedir-acceso` | `pagina=terminos\|privacidad` | → `/#whitelist` (términos; privacidad usa `legal-ayuda` → `/support`) |
| legal | `legal-ayuda` | `pagina=privacidad` | Portada privacidad → `/support` |
| legal | `legal-discord` | `pagina` | → `/#discord` |
| legal | `legal-volver` | `pagina` | → `/` |
| error | `error-404-view` | `path=<pathname>` | Render 404 (sin query/hash) |
| error | `error-404-exit` | `destino=inicio\|empezar\|discord\|plugins\|support\|whitelist` | Salidas 404 |
| error | `discord-503-view` | `reason=sin-invite\|invalido` | Render 503 `/discord` |

- None blocking. Implementation verifies at runtime: (a) Umami version/plan at `da.chrislabs.net` for heatmap/replay availability — **resolved 2026-12-11**: instance reachable (`/api/heartbeat` ok), `script.js` + `recorder.js` return 200, `GET /api/websites/<id>/recorder` returns 200 (replay capture active), prior finding stands (`maskLevel:"moderate"`, `sampleRate:0.15`, `maskAllInputs:true` — whitelist nick/contacto masked); production `mc.chrislabs.net/` renders both tags and realtime receives pageviews per the pageview change; heatmaps feed off the same tracker with no extra site code. (b) exact whitelist success/error render path (anchor `:target` vs. redirect vs. 400) — already 303 → `/#confirmacion` + 400 `SolicitudPagina`, confirm outcome hook placement during implementation.
