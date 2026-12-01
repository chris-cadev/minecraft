# Tasks

## 1. Discord in the beginner checklist (D1)

- [x] 1.1 Add the Discord prerequisite item to the `¿Qué necesitas?` list in `www/src/components/Hero.astro` (`✓ Una cuenta de Discord (es gratis): por ahí llegan el aviso de acceso y la versión.`) and change the count label from "5 cosas" to "6 cosas". Verify: home page shows six items and the label reads "6 cosas"; no other hero copy changed.

## 2. Java demoted to the conditional note (D2)

- [x] 2.1 Delete the `Descargar Java` ghost button from the `.descargas` cluster in `www/src/components/Tutorial.astro` (Paso 1 choice area), leaving "Descargar Minecraft" and "Ver launchers gratis". Verify: `grep -n "adoptium" www/src/components/Tutorial.astro` shows exactly one match — inside the "¿Y Java? Solo en estos casos" note — and Paso 1 renders no Java button at desktop or 390px.

## 3. Mobile anchor chips under the hero (D3)

- [x] 3.1 Add a chips row to `Hero.astro` below the hero content: `<nav aria-label="Atajos de la guía">` with links `#paso1` (Cómo entrar), `#servidores`, `#whitelist`, `#discord`, `#faq`, styled after the existing tutorial jump bar (chip background, `flex-wrap`, padding so each chip is ≥44px tall). Verify: at 390px the row is visible and every chip's anchor target exists; at 1280px it is `display:none`.
- [x] 3.2 Scope visibility with a media query mirroring `Header.astro`'s 820px breakpoint and add a one-line comment in both style blocks noting the coupling. Verify: resizing across 820px toggles exactly one of header-nav/chips; no width shows both or neither.

## 4. Capture payload budget via committed WebP (D4)

- [x] 4.1 Create `www/scripts/comprime-capturas.mjs` (+ npm script `capturas:webp`) that converts each of the 7 `public/capturas/*.png` to `*.webp` with `ffmpeg -i <src>.png -vf "scale=1280:-1:flags=lanczos" -c:v libwebp -quality 78 <src>.webp`, records that exact command in the script header, prints per-file sizes, and exits non-zero if any WebP exceeds 500 KB or the 7 files exceed 2 MB total. Verify: `npm run capturas:webp` succeeds and prints sizes under the gates; if the default quality misses the gate on a file, raise width/quality tradeoffs per file until compliant and re-check legibility of the red annotation arrows at rendered width.
- [x] 4.2 Switch the seven tutorial `<figure>` images in `Tutorial.astro` to `/capturas/*.webp` with explicit `width`/`height` attributes matching the 1280px rendition, and update the header comment of `scripts/capturas.mjs` to note that `capturas:webp` must be re-run after any regenerated capture. Verify: scrolling all tutorial steps at 390px shows every screenshot (no broken figures), the lightbox opens the WebP rendition, and the browser's network panel attributes ≤2 MB total to `/capturas/`.

## 5. Regression coverage

- [ ] 5.1 Add `www/test/onboarding.test.mjs` (Playwright, following the existing `test:ui` pattern with `UI_SKIP_BUILD=1`) asserting: checklist contains "Discord" and its label equals the item count; `.descargas` contains no adoptium link; at 390px the `Atajos de la guía` chips are visible, ≥44px tall, with resolvable anchors, and hidden at 1280px; committed `public/capturas/*.webp` respect the 500 KB / 2 MB gates. Wire it into the `test:ui` script chain. Verify: `npm run test:ui` passes locally and fails when any of the four behaviors is reverted.
- [ ] 5.2 Build and deploy check: run `npm run build` in `www/`, then after the normal `scripts/www-deploy.sh` flow re-run the Playwright walkthrough spot-checks against production (hero checklist "6 cosas", Paso 1 without Java button, chips at 390px, total capture transfer ≤2 MB on scroll). Verify: production matches the spec scenarios; note any deviation before closing the change.
