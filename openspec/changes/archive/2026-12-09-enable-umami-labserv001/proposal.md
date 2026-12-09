# Proposal

## Why

The operator's Umami instance (`https://da.chrislabs.net`) now has the `mc.chrislabs.net` site created (website ID `37a6e30b-419b-4f85-bf04-1ce30e235c36`) and its setup snippet ships **two** tags: `script.js` (pageviews) and `recorder.js` (session replay). The codebase renders only `script.js` (`Base.astro`), and labserv001 has no `UMAMI_*` env set — so production currently collects zero analytics. This change closes both gaps: render the recorder tag and actually enable Umami on the deployed site.

## What Changes

- `www/src/layouts/Base.astro`: alongside the existing `script.js` tag, render a second `<script defer src="<UMAMI_HOST_URL>/recorder.js" data-website-id="<UMAMI_WEBSITE_ID>">`, gated by the **same** two env vars (no new variable, same trailing-slash normalization). Missing/empty env → neither tag, exactly as today.
- labserv001 deployment: set `UMAMI_HOST_URL=https://da.chrislabs.net` and `UMAMI_WEBSITE_ID=37a6e30b-419b-4f85-bf04-1ce30e235c36` in the compose env file at `~/services/net.chrislabs/mc/www` (host-only, 0600) and recreate the `www` container so public pages serve both tags.
- `www/src/pages/privacy-policy.astro`: update the Umami disclosure — the site now records anonymous session replays (mouse/scroll/click activity), not just anonymous pageviews; keep the "only if configured / no tracking locally" framing and state no PII (passwords, whitelist form values, tokens) is intentionally captured.
- Docs: `www/README.md` + `.env.example` describe the derived `recorder.js` tag (host + ID from env only, canonical form unchanged); the website UUID appears only in deploy docs/comments, never in committed code.
- Exclusions unchanged: `/admin/*`, `/api/*`, `/overlay/*` render no tracker and no recorder (admin service never receives `UMAMI_*` per compose).

## Capabilities

### New Capabilities

- `www-analytics-recorder`: Umami session-replay recording on public pages via the env-derived `recorder.js` tag, its production enablement on labserv001, matching privacy disclosure, and continued exclusion of admin/api/overlay surfaces.

### Modified Capabilities

None in `openspec/specs/` (the `www-analytics` delta from `add-umami-analytics` is not yet synced to main specs; this change extends it at the recorder level without altering its existing requirements).

## Impact

- Affected code: `www/src/layouts/Base.astro` (one extra tag), `www/src/pages/privacy-policy.astro` (Umami sections), `www/README.md`, `www/.env.example`.
- Affected deployment: `~/services/net.chrislabs/mc/www/.env` on labserv001 (two variables) + `docker compose up -d www`; no new env vars, no compose file changes (both `UMAMI_*` already interpolated for the `www` service).
- Related in-flight change: `add-umami-events-tracking` (0/16) assumed replays ride on `script.js`; with this change the recorder tag is explicit. Event names and pageview behavior are otherwise untouched; the two changes stack cleanly on `Base.astro`.
- External dependency: Umami instance serving `/recorder.js` (Umami ≥ 2.17 with replay enabled); if the path 404s, the tag fails silently and pageviews keep working (`defer`, no page-break).
- Privacy: session recording is more than anonymous counting — the privacy-policy update ships in the same change so disclosure and enablement land together.
