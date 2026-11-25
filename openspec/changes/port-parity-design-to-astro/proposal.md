# Proposal

## Why

A static HTML/CSS reference design (`www/Visually-Stunning-Fully-Responsive-Spanish-language-Minecraft/`: `index.html`, `admin.html`, `styles.css`) already captures the look, copy, and structure we want, but `www/` has no real Astro application yet. We need the production site to match that design pixel-faithfully while running as a dynamic Astro app backed by SQLite.

## What Changes

- Port the reference design to an Astro SSR app in `www/` (routes, components, global styles), preserving tokens (colors, Silkscreen/Inter type, radius, spacing), responsive behavior, copy in Spanish, and form/admin states — per `DESIGN-HANDOFF.md` fidelity contract. The reference folder stays untouched as the visual source of truth.
- Public site parity with `index.html`: header/nav, hero (empezar), server cards (servidores), Discord section, step-by-step tutorial (paso1 + normas + FAQ), and whitelist form section with validation + confirmation states.
- Admin surface parity with `admin.html` as a separate local `www/admin/` folder/route group reading the same SQLite database: pending-requests table with full reviewer context and approve/reject actions.
- Wire the parity form and admin table to real SQLite persistence (replacing the static placeholders), keeping the exact visual states from the reference.
- Keep the prior plan (`add-minecraft-www-site`: env-driven server list, mise push to `restry:5000`, labserv001 compose run) as the delivery mechanism; this change only adds the parity-design implementation on top.

## Capabilities

### New Capabilities

- `www-site`: Astro port of the reference public design — routes, tokens, responsive layout, Spanish copy, and server-list rendering with design-parity fidelity.
- `www-whitelist`: Functional parity of the reference whitelist form and the separate `admin/` review surface backed by SQLite (submit → persist → review → approve/reject).

### Modified Capabilities

- None.

## Impact

- New Astro code under `www/` (`src/pages`, `src/components`, global CSS extracted from `styles.css`); reference folder is read-only input, never edited.
- New `www/admin/` local folder for the admin surface, sharing the SQLite data-access module with the public form.
- No changes to `server/` PaperMC scripts; container/mise delivery follows the prior change's plan.
- Note: `add-minecraft-www-site` (in progress) introduces the same capability paths; archive that change first, then this one, so deltas merge in order.
