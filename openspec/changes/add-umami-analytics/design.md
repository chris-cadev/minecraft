# Design

## Context

See `proposal.md` for motivation. Current state: `www/src/layouts/Base.astro` (public: `index.astro`, `plugins.astro`) has a static `<head>` with no analytics. `AdminBase.astro` is separate. Env pattern: `.env` for local dev via `dotenv.config()` in `astro.config.mjs`; production values come from `docker-compose` env on labserv001 (same as `SERVERS_JSON`, `ADMIN_USER`). SSR `output: 'server'` renders per request, so `process.env` / `import.meta.env` is available at render time. Operator's Umami host: `https://da.chrislabs.net/` (default script path `/script.js`), website ID already created.

## Goals / Non-Goals

**Goals:**
- Env-driven Umami tag on public pages, silent when unconfigured.
- Zero hardcoded host/ID in committed code.
- Admin never tracked; tracker never blocks render.

**Non-Goals:**
- No custom events, no cookie banner, no Do-Not-Track handling (Umami is cookieless by default).
- No `PUBLIC_`-prefixed client env migration for existing vars.
- No changes to `www-site` visuals, copy, or media budget.

## Decisions

1. **Read `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID` server-side in `Base.astro`, render conditionally.**
   Rationale: matches existing `SERVERS_JSON` request-time pattern (`process.env.SERVERS_JSON` in pages); no rebuild needed when compose env changes; empty/missing → render nothing.
   Alternative considered: `PUBLIC_UMAMI_*` via `import.meta.env` — equivalent for SSR-rendered tag, but existing vars are non-`PUBLIC_` server env; stay consistent, avoid leaking intent that client JS needs them.

2. **Normalize host (strip trailing `/`) and append `/script.js` at render; keep full host in env.**
   Rationale: env holds `https://da.chrislabs.net` cleanly; code tolerates a trailing slash. Keeps `.env.example` obvious.
   Alternative considered: env holds full script URL — rejected, splits host vs path ambiguity across deploys.

3. **Inject in `<head>` with `defer` + `data-website-id`, no extra attributes.**
   Rationale: Umami v2 default; `defer` preserves first paint; no `data-auto-track` customization needed (pageviews automatic).
   Alternative considered: footer injection or `async` — `defer` in head is Umami docs default and executes in order.

4. **Exclude `AdminBase.astro` entirely (no tag, no env read).**
   Rationale: moderator panel must not pollute visitor stats; simplest guarantee is absence, not `data-exclude` filters.

5. **Document in `.env.example` (empty values + comments) and wire compose env; no real values committed.**
   Rationale: tag contents are public in view-source, but source-of-truth stays env so staging/prod IDs can differ; follows `SERVERS_JSON`/admin-creds precedent.

## Risks / Trade-offs

- [Risk] Wrong script path if Umami uses a custom `TRACKER_SCRIPT_NAME` → tag 404s, silent no-data. Mitigation: verify task checks network tab for `script.js` 200 + `collect` call; note path assumption in README.
- [Risk] Trailing-slash or path in `UMAMI_HOST_URL` yields `//script.js` → Mitigation: normalize in code + document canonical form `https://da.chrislabs.net` (no trailing slash).
- [Risk] Ad-blockers block Umami → undercount. Accepted: privacy-friendly tradeoff, no proxy planned.
- [Risk] Compose env missing on labserv001 → prod untracked silently. Mitigation: deploy task verifies page source contains tag.

## Migration Plan

- Deploy: merge code, set `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID` in `www/docker-compose.labserv001.yml` (or compose env), `compose up -d`; no DB migration, no rebuild on value change.
- Verify: `curl` page source shows tag; browser network shows `script.js` 200.
- Rollback: unset env + `compose up -d` (tag disappears); or re-tag previous image — SQLite volume untouched.

## Open Questions

None. Script path confirmed as default `/script.js` unless operator customized the Umami install — verify during implementation.
