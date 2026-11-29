# Design

## Context

- www is Astro 5 SSR (`output: 'server'`, node standalone adapter). Server routes read config from `process.env` per request (see `SERVERS_JSON` in `index.astro`, `DB_PATH`, `UMAMI_*`).
- The invite link is currently hard-coded in `www/src/components/Discord.astro` (`https://discord.gg/wZdH3Vye4n`). No `DISCORD_*` variable exists in `.env`, `.env.example`, or compose files (verified by grep).
- The home page has an in-page section with `id="discord"` (anchor `/#discord`). The new route `/discord` is a different URL and does not collide with it.
- See `proposal.md` for motivation; see `specs/` for the behavior contract.

## Goals / Non-Goals

**Goals:**

- One memorable public shortcut (`GET /discord`) with a plain HTTP redirect — no JS, no page body.
- Single source of truth for the invite: `DISCORD_INVITE_URL` env var, wired from repo root through compose to the container.

**Non-Goals:**

- No click tracking, analytics, or logging of redirects.
- No change to `/#discord` anchor navigation, whitelist, admin, or tunnel config.
- No invite-URL validation beyond trim + non-blank (any `https://` value is accepted; operator owns correctness).

## Decisions

1. **Endpoint as `www/src/pages/discord.ts` (`GET`, `prerender = false`) returning 302.**
   Rationale: matches the existing `APIRoute` pattern (`api/whitelist.ts` already returns redirects via `Response`); zero HTML bytes, works with JS disabled, cheap to test with curl.
   Alternative considered — `discord.astro` page calling `Astro.redirect`: renders page machinery for something that needs no body; rejected.

2. **Homepage CTA links to `/discord` (internal), not to the env URL directly.**
   Rationale: single choke point — rotating the invite touches only the env var; the component needs no env access and stays static. One extra same-origin hop is negligible.
   Alternative considered — component reads `DISCORD_INVITE_URL` directly: duplicates the source and couples a presentational component to env; rejected.

3. **Missing/blank env → `503` with a short Spanish message + link to `/`.**
   Rationale: fail loudly instead of redirecting to a broken or guessed destination; 503 (not 404) signals an operator config gap, and Spanish matches the site's voice.
   Alternative considered — fall back to the current hard-coded invite: keeps working but silently reintroduces the hard-coded URL the change removes; rejected.

4. **Env name `DISCORD_INVITE_URL`, leída vía `astro:env/server` con schema en `astro.config.mjs` (`envField.string`, `context: server`, `access: secret`, `optional: true`).**
   Rationale: acceso tipado (`string | undefined`, verificado con `tsc` tras `astro sync`) en vez de `process.env` sin tipos — el resto del código www aún usa `process.env` (convención previa sin `@types/node`), pero lo nuevo usa la vía idiomática de Astro 5. Las secretas se resuelven de `process.env` en runtime (docker), por eso es opcional y el endpoint degrada a 503 si falta; validado que el dev server y `astro build` arrancan sin la variable.
   Wiring: schema en `www/astro.config.mjs`, placeholder en `www/.env.example`, `DISCORD_INVITE_URL: ${DISCORD_INVITE_URL:-}` en `www/docker-compose.yml` (servicio `www`) y doc en `docker-compose.labserv001.yml` + `www/README.md`. Nunca commitear un valor real de invitación.

## Risks / Trade-offs

- [Risk] Operator deploys without setting the var → `/discord` answers 503 → Mitigation: placeholder + docs in `.env.example` and compose comments; homepage still renders (button just leads to the 503 page).
- [Risk] Cached 302 in browsers after an invite rotation → Mitigation: use 302 (not 301), so browsers revalidate each visit.
- [Risk] Someone bookmarks `/discord` expecting site content → Mitigation: accepted; the path's sole purpose is the redirect (per proposal), and `/` + `/#discord` still serve content.

## Migration Plan

1. Deploy with `DISCORD_INVITE_URL` set to the current invite (`https://discord.gg/wZdH3Vye4n`) — behavior unchanged for visitors, URL now env-driven.
2. Rotate the Discord invite whenever desired: change only the env var, restart `www`.
3. Rollback: unset the route file / redeploy previous image; homepage anchor section is untouched.
