# Proposal

## Why

The site currently has no browser-tab icon and the header brand mark is a generic CSS block (green/brown squares). Visitors cannot visually identify the tab, and the header lacks a recognizable logo. Using the provided grass-block pixel-art as both favicon and logo gives instant Minecraft identity.

## What Changes

- Commit the provided grass-block image (`Minecraft_2009_icon-gameboy.png`, 480×432 RGBA, ~14 KB) as the canonical site logo asset under `www/public/`.
- Expose it as the browser icon for every page via `Base.astro` (`<link rel="icon">` + Apple touch icon), so the tab shows the grass block.
- Replace the CSS-only `.marca-bloque` brand mark in the public `Header.astro` with the logo image (32 px, pixelated rendering, meaningful alt/aria).
- Apply the same logo mark to the admin header brand marks for consistency.
- Keep existing header text ("Nuestra guía Minecraft") and layout unchanged; logo is a drop-in mark replacement.

## Capabilities

### New Capabilities

- `www-branding`: Site brand identity — favicon/browser icon set and header logo mark derived from the grass-block asset, including asset location, sizes/formats served, and where the mark appears.

### Modified Capabilities

<!-- No existing spec requirements change; www-site visual parity stays intact. -->

## Impact

- Affected code: `www/src/layouts/Base.astro` (head icons), `www/src/components/Header.astro` (brand mark), `www/src/pages/admin/index.astro` + `www/src/pages/admin/chat.astro` (same mark), `www/public/` (new logo/favicon assets + README note).
- No API, DB, env, or routing changes. Minor static-asset payload increase (~tens of KB for PNG/ICO variants).
- Risk: source image has a black background and is non-square (480×432); favicon at 16 px may look muddy unless padded/cropped — design will decide handling.
