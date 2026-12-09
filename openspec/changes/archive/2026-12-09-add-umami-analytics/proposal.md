# Proposal

## Why

The Minecraft site (`www/`) has no visitor analytics. The operator runs Umami at `https://da.chrislabs.net/` and wants privacy-friendly pageview tracking on the public site, with host and keys supplied via environment — never hardcoded — so local/staging/prod can differ.

## What Changes

- Inject the Umami tracker `<script defer src="<HOST>/script.js" data-website-id="<ID>">` into the `<head>` of public pages rendered through `Base.astro`.
- Read tracker host + website ID from environment at request time (`UMAMI_HOST_URL`, `UMAMI_WEBSITE_ID`); render nothing when either is missing/empty (local dev stays untracked by default).
- Document both variables in `www/.env.example` with empty values (no secrets committed) and wire them through `docker-compose` env on labserv001.
- Exclude `AdminBase.astro` (`/admin/`) from tracking.
- Keep the tracker non-blocking (`defer`) so it does not affect render or the demo-media payload budget.

## Capabilities

### New Capabilities

- `www-analytics`: privacy-friendly visitor analytics for the public www site (env-driven tracker injection, no-tracking default, admin exclusion).

### Modified Capabilities

None. `www-site` visual/behavioral requirements are unchanged; analytics adds no pixels or copy.

## Impact

- Affected code: `www/src/layouts/Base.astro`, `www/.env.example`, `www/docker-compose` env wiring (labserv001 override), `www/README.md` env docs.
- No new npm dependencies (plain `<script>` tag).
- External dependency: Umami instance at `https://da.chrislabs.net/` + website ID created by the operator.
- Risk: wrong host path (`/script.js` vs custom) or invalid website ID silently yields no data — mitigated by documenting the expected values and a verify-with-network-tab task.
