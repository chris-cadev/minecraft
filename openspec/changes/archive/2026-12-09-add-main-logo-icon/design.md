# Design

## Context

See proposal.md Why. Current state (verified in repo):

- `www/src/layouts/Base.astro` renders `<head>` with only charset/viewport/title/description — no `<link rel="icon">`, so tabs show the browser default.
- Public brand mark is pure CSS: `Header.astro` `.marca-bloque` (32 px, two stacked spans: green top, brown striped bottom). Same pattern duplicated inline in `www/src/pages/admin/index.astro` and `www/src/pages/admin/chat.astro` (styles in `admin.css`).
- `www/public/` holds fonts, capturas, videos; no favicon files despite `public/README.md` mentioning "favicons".
- Source asset: `Minecraft_2009_icon-gameboy.png`, 480×432 RGBA, ~14 KB, grass-block pixel-art centered on a black surround (Game Boy frame). Non-square, opaque block + black padding.
- `astro.config.mjs` sets the image service to `noop` (no sharp dependency) — so all icon variants must be pre-generated static files, not runtime-optimized `<Image>`.

## Goals / Non-Goals

**Goals:**

- One canonical logo file in `www/public/` plus pre-generated favicon/touch variants, all same-origin and cache-friendly.
- Tab icon on every page using the shared layout, and 32 px pixel-crisp header mark in public + admin headers.

**Non-Goals:**

- No new header component or brand redesign (text, nav, colors, layout unchanged).
- No `site.webmanifest`, mask-icon, or OG/Twitter card work (follow-up if wanted).
- No SVG re-trace of the pixel-art; raster PNG/ICO only.

## Decisions

### 1. Asset set: PNG-first, ICO for legacy

- Commit source as `www/public/logo.png` (optimized copy of the provided file, max 480 px side).
- Pre-generate: `www/public/favicon-32x32.png` (32 px), `www/public/favicon-16x16.png` (16 px), `www/public/apple-touch-icon.png` (180 px, opaque flattened on dark `#121713`), `www/public/favicon.ico` (16+32+48 multi-size for old browsers).
- Head in `Base.astro`:
  ```html
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
  <link rel="shortcut icon" href="/favicon.ico" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <meta name="theme-color" content="#121713" />
  ```
- Alternative considered: single SVG favicon / ICO-only. Rejected: source is raster pixel-art; an SVG trace would blur or bloat, and ICO-only skips Apple touch. PNG + ICO covers modern + legacy with zero runtime cost.
- Alternative considered: `astro/assets` import +Sharp. Rejected: project deliberately uses the `noop` image service to avoid the sharp binary; static `public/` files fit that constraint.

### 2. Black surround: crop, then square-pad with transparency

- Pipeline: auto-crop the outer black frame to the block's tight bounding box, then center-pad to 1:1 with transparency, then nearest-neighbor downscale to each size.
- Why: 480×432 non-square would squash or letterbox unpredictably at 16 px; tight-crop keeps the block maximally legible, transparency avoids a black square on light-mode tabs while blending into the dark header.
- Alternative considered: keep black frame as-is. Rejected: at 16 px the block becomes tiny inside the frame; also forces a black tile on light browser themes.
- Alternative considered: fully remove background inside block crevices (chroma-key). Rejected: block is opaque pixel-art; crevice transparency would create holes. Only the outer frame is cropped.

### 3. Header mark: drop-in `<img>`, same box

- Replace `<span class="marca-bloque">…</span>` with:
  ```html
  <img class="marca-logo" src="/logo.png" width="32" height="32" alt="" aria-hidden="true" />
  ```
  CSS: `width:32px;height:32px;border-radius:var(--radio);border:1px solid var(--borde-claro);image-rendering:pixelated;flex:none;background:#121713`.
- Keep `.marca-bloque` CSS in place (unused fallback) or remove in the same change — removal is safe since no other consumers exist after the swap.
- Admin pages (`admin/index.astro`, `admin/chat.astro`) get the identical `<img>` swap; no shared partial is introduced (3 call sites, trivial duplication, avoids a new component abstraction for a static tag).
- Decorative marking (`alt=""` + `aria-hidden`) because the parent `<a>` already exposes the accessible name; avoids double-announcing.
- Alternative considered: new `Logo.astro` component. Rejected: overkill for one static tag used in 3 places with slightly different link labels.

## Risks / Trade-offs

- [Risk] 16 px favicon muddy even after crop → Mitigation: verify 16 px output by eye; if illegible, ship a hand-tuned 16 px variant with thickened top-green band rather than pure downscale.
- [Risk] Source file lives outside the repo (`/mnt/Persist/Downloads/…`) and may not exist on CI/deploys → Mitigation: the committed `public/logo.png` becomes the source of truth; generation commands run once locally (ImageMagick/ffmpeg + `icotool` or `convert`), outputs committed, no build-time dependency.
- [Risk] Admin header drift (3 duplicated marks) → Mitigation: single change touches all 3; note in `public/README.md` that the logo asset backs all three.
- [Trade-off] Extra ~30–60 KB of PNG/ICO assets vs. zero before → accepted; still far below the 6 MB demo-media budget and cache-immutable.

## Migration Plan

1. Copy provided PNG into `www/public/logo.png` (optimize: `optipng`/`pngcrush` pass, keep RGBA).
2. Generate `favicon-16x16.png`, `favicon-32x32.png` (nearest-neighbor), `apple-touch-icon.png` (180, flattened on `#121713`), `favicon.ico` (16/32/48); commit all + update `www/public/README.md` with the generation commands.
3. Edit `Base.astro` head (icon links + theme-color), `Header.astro` + 2 admin pages (img swap + `.marca-logo` CSS).
4. Verify: `bun run build` + `preview`; check tab icon, header at 390 px and desktop, admin pages, 404/support/legal pages (all use `Base`/`AdminBase` — confirm `AdminBase.astro` also gets the head links or inherits them).
5. Rollback: revert the 4 file edits and delete the new `public/` assets; old CSS block restores automatically if its CSS was kept.

## Open Questions

- None blocking. Minor follow-up for the reviewer: keep the `.marca-bloque` CSS as dead fallback or delete it in this change? Default: delete to avoid dead code.
