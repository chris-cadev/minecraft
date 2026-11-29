# Proposal

## Why

`/directo` buries its only job — watching — inside a 1120px guide layout with a full portada on top and a 1.65fr/1fr split. On wide screens the player is ~650px wide and below the fold, and chat never stretches to match it. Option A (theater) makes the stream the figure, not the footer.

## What Changes

- Replace the guide-style `portada` on `/directo` with a compact live bar (kicker + title + single `Abrir en Twitch` escape hatch + `Volver`).
- Promote the stream stage to a full-width theater block (`~1600px` max, edge-to-edge on large screens) with player dominant over chat (approx 2.2fr / 1fr on desktop).
- Fix the stretch/sync bug so chat height always equals player height on desktop (`100%` with a definite parent, `min-height` fallback) and stacks below player on narrow viewports.
- Keep offline (no channel), no-JS (plain Twitch link, 200), and blocked-iframe fallback (visible link) behavior unchanged.
- Keep tokens, buttons, header/footer, skip-link, and Spanish copy voice; no new deps, no Twitch API.

## Capabilities

### New Capabilities

- `www-stream`: dedicated live-stream page theater layout — player-first stage, matched chat height, compact header bar, responsive stacking, and fallback states.

### Modified Capabilities

_No changes to existing main-spec requirements; `www-site` visual parity and responsive rules continue to apply and are referenced by the new delta._

## Impact

- Affected: `www/src/pages/directo.astro`, `www/src/components/StreamEmbed.astro` (styles + markup only), possibly `global.css` stage utility.
- No API, env (`TWITCH_CHANNEL`, per-request `parent`), ingest, or DB changes.
- Risk: diverges from `plugins.astro`/`support.astro` portada pattern — intentional, documented as watch-page exception. Coordinate copy with in-flight `improve-wording-microcopy` 3.2.
