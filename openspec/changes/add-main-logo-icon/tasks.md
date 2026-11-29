# Tasks

## 1. Logo and icon assets

- [x] 1.1 Commit `www/public/logo.png` from the provided grass-block source and verify `file www/public/logo.png` reports PNG 480 px-side RGBA
- [x] 1.2 Generate `favicon-16x16.png`, `favicon-32x32.png` (tight-crop black frame, square-pad transparent, nearest-neighbor) and verify both open and show the block centered at native size
- [x] 1.3 Generate `apple-touch-icon.png` (180×180, flattened on `#121713`) and multi-size `favicon.ico` (16/32/48), and verify sizes with `file`/`identify`
- [x] 1.4 Document the asset pipeline in `www/public/README.md` (source file, exact generation commands, output list) and verify the documented commands re-run as written

## 2. Browser-tab icons

- [x] 2.1 Add favicon links (`32x32`, `16x16`, `shortcut icon`), `apple-touch-icon`, and `theme-color #121713` to `www/src/layouts/Base.astro` head and verify they render in built HTML via `grep -o 'rel="icon[^>]*' dist/index.html`
- [x] 2.2 Add the same icon links to `www/src/layouts/AdminBase.astro` head and verify they render in built admin HTML

## 3. Header logo mark

- [x] 3.1 Replace `.marca-bloque` span with 32×32 decorative `<img src="/logo.png" class="marca-logo">` plus `.marca-logo` CSS (`image-rendering:pixelated`, same radius/border) in `Header.astro` and verify no layout shift at 390 px and desktop widths
- [x] 3.2 Apply the identical `<img>` swap in `www/src/pages/admin/index.astro` and `www/src/pages/admin/chat.astro`, remove now-unused `.marca-bloque` CSS, and verify admin headers match the public mark visually

## 4. Verification

- [x] 4.1 Run `bun run build` in `www/` and verify the build succeeds with the new `public/` assets copied to `dist/`
- [x] 4.2 Manual check in `preview`: tab icon visible, header logo crisp on standard and high-DPI, graceful header with images blocked, and total added `public/` payload under 150 KB via `du -cb`
