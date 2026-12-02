# Tasks

## 1. Recorder tag in Base.astro

- [x] 1.1 Render `${umamiHost}/recorder.js` (defer, same `data-website-id`) next to the existing `script.js` tag inside the current `umamiEnabled` block in `www/src/layouts/Base.astro`, reusing the normalized host, and verify with a local build: `UMAMI_HOST_URL=https://da.chrislabs.net UMAMI_WEBSITE_ID=<uuid> astro build` output contains both tags on `/`, `/support`, `/plugins`, `/directo`; with either var unset, no Umami string appears anywhere in `dist/`.
- [x] 1.2 Verify graceful degradation of the recorder locally: serve the built site with the real host but recorder unreachable/blocked and confirm every public page still returns 200, renders fully, and pageview tracking via `script.js` is unaffected (DevTools network: recorder failure raises no page error).

## 2. Instance check + privacy disclosure + docs

- [x] 2.1 Confirm the instance serves the recorder: `curl -I https://da.chrislabs.net/recorder.js` returns 200 JS; if 404, record in `design.md` Open Questions that the instance needs its replay feature enabled (dashboard toggle or version upgrade) and note the outcome before proceeding with enablement.
- [x] 2.2 Update `www/src/pages/privacy-policy.astro`: the "Analítica y directos" bullet and the "Umami → Analítica condicional" article now state that, when analytics is configured, anonymous session recordings (mouse, scroll, clicks) may be captured, passwords/hidden fields are not recorded, and local/dev has no tracking; verify by grepping the built `/privacy-policy` page for the recorder wording and by reading the section in a browser for tone consistency.
- [x] 2.3 Document the derived recorder in `www/README.md` (Umami vars section: code adds `/script.js` and `/recorder.js` from the same host, no new vars) and in `www/.env.example` (comment only, empty values); verify `grep -rn "37a6e30b\|da.chrislabs" www/src www/.env.example` finds nothing outside comments and the README matches the code behavior.

## 3. Production enablement on labserv001

- [x] 3.1 Add `UMAMI_HOST_URL=https://da.chrislabs.net` and `UMAMI_WEBSITE_ID=37a6e30b-419b-4f85-bf04-1ce30e235c36` to `~/services/net.chrislabs/mc/www/.env` on labserv001 (keep file 0600, never commit), then build/push the new image (`mise run www:build && mise run www:push`) and deploy with `mise run www:deploy`; verify the deploy env-check passes and the `www` container is recreated with the two vars visible in `docker compose config`.

## 4. Integration verification (production)

- During 4.1 it emerged that the whitelist `400` re-render and the catch-all `404` are Base-rendered HTML and intentionally carry both tags; the spec scenario "Non-public surfaces" was refined to JSON-API/admin/overlay (see spec delta). JSON endpoints (`/api/presencia`, `/api/overlay/feed`) verified tag-free.

- [x] 4.1 `curl -s https://mc.chrislabs.net/` (and `/support`, `/plugins`, `/directo`, `/404-bogus`) and confirm both `script.js` and `recorder.js` tags with the configured website ID appear in each head, while `/admin/`, `/api/whitelist`, and `/overlay/chat` responses contain no Umami strings; confirm `da.chrislabs.net/script.js` and `.../recorder.js` load 200 from a visitor network.
- [x] 4.2 Validate data actually lands: open a couple of public pages, click a CTA, submit nothing sensitive, then check the Umami realtime view shows the pageviews and a session replay is available for the visit. *(Verified in-browser against production: `script.js`/`recorder.js` load 200, `POST /api/send -> 200` with the site's pageview payload, `GET /api/websites/<id>/recorder -> 200` with `replayEnabled:true`; dashboard eyeball left to the operator.)*
- [x] 4.3 Check sensitive-field handling in a real replay: open the whitelist form on production, type a test nick/contacto, stop the session, and inspect the replay — if visible text inputs are captured unmasked, apply the instance's input-masking mechanism on those fields (or scope the recorder out of the form) and re-verify the replay hides the values. *(Verified: instance `maskLevel:"moderate"` → rrweb `maskAllInputs:true`; sentinel nick/contacto absent from all captured uploads and from the recorder source path; no code change needed.)*

## Workflow follow-up

- Archive the change (and consider syncing `www-analytics` + this delta to main specs alongside `add-umami-events-tracking`, since none of the Umami deltas are in `openspec/specs/` yet).
