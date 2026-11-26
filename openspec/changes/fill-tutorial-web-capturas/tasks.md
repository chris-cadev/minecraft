# Tasks

## 1. Capture tooling

- [x] 1.1 Add `playwright` to `www` devDependencies and a `capturas` script (`node scripts/capturas.mjs`) in `www/package.json`, and verify `npm install` succeeds and `npm ls playwright` reports the package without downloading a browser.
- [x] 1.2 Create `www/scripts/capturas.mjs` that launches the system Chromium (`/usr/bin/chromium`, `CHROME_NODE`-overridable), captures the web targets from design D3/D4 at a fixed 1920×1080 `es-ES` viewport, exits non-zero on any failure, and documents in its header the fillable slots, the Paso 2 slot that is a live form rather than an image, and the seven that stay pending (Foto 1B, 1C, 1D, 3A–3D); verify with `node --check www/scripts/capturas.mjs` and that `npm run capturas` from `www/` reports each output path.
- [x] 1.3 Document the regeneration workflow (`npm run capturas`, network needed, committed PNGs are source of truth) in `www/README.md`, and verify the documented command runs exactly as written.

## 2. Generate the two image assets

- [x] 2.1 Run the script's minecraft.net capture and verify `www/public/capturas/paso1-descarga-minecraft.png` exists, is a valid PNG at 1920px wide, and shows the download page rather than a consent/bot wall.
- [x] 2.2 Run the adoptium capture and verify `www/public/capturas/paso1-java-temurin.png` exists, is a valid PNG at 1920px wide, and shows the Temurin releases page.
- [x] 2.3 Drop the Captura 2 screenshot now that Paso 2 renders the live form: delete `www/public/capturas/paso2-formulario-relleno.png`, remove its capture block from `www/scripts/capturas.mjs` (and the now-unneeded local-server handling), and update the `www/README.md` capture section (two images + live-form note); verify `npm run capturas` reports only the two PNG paths, `ls www/public/capturas/` holds exactly those two plus the pre-existing Paso 4 pair, and no `paso2-formulario-relleno` reference remains anywhere in `src/`, `scripts/` or `README.md`.

## 3. Tutorial media

- [x] 3.1 Replace the Foto 1A `.captura-marco` figure in `www/src/components/Tutorial.astro` with an `<img src="/capturas/paso1-descarga-minecraft.png">` (Spanish `alt`, `width="1920"`, `height="1080"`, `loading="lazy"`) and a caption describing the real screenshot; verify the rendered HTML contains the `<img>` with those attributes and no `Foto 1A · Descarga` placeholder box.
- [x] 3.2 Replace the Foto 1E figure the same way with `paso1-java-temurin.png`; verify the rendered HTML contains that `<img>` with alt/width/height/lazy and no `Foto 1E · Java` placeholder box.
- [x] 3.3 Extract the form card out of `WhitelistForm.astro` into a reusable `www/src/components/WhitelistFormCard.astro` (props `errores`, `valores`, `prefijo` defaulting to `''`, all DOM ids built from the prefix, form styles moved with the markup), render it in Paso 2 with `prefijo="paso2-"` in place of the screenshot figure with an explanatory `figcaption`, and verify the rendered HTML has two `action="/api/whitelist"` forms, the Paso 2 ids carry the `paso2-` prefix, the `#whitelist` section keeps the original unprefixed ids, and no `paso2-formulario-relleno.png` reference remains.
- [x] 3.4 Verify the shared form end to end against the dev server: POST invalid data → 400 error page with the Spanish message, the original unprefixed field ids and the submitted values preserved; POST valid data → 303 to `/#confirmacion` with one new `pending` row, then delete that test row so `requests` returns to its previous count.

## 4. Documentation and integration checks

- [x] 4.1 Verify the home page at 390px and 1440px (dev server + Chromium) shows the two new images inside their figures, the Paso 2 form usable in place, no horizontal overflow, and that every `id` on the page is unique while Foto 1B, 1C, 1D, 3A, 3B, 3C and 3D still render their dashed `.captura-marco` boxes with the original "Aquí irá foto…" captions.
- [x] 4.2 Run `npm test` and `npm run build` in `www/` and verify both pass with the new dependency and markup.
- [x] 4.3 Confirm no real personal data appears in the committed PNGs or in the Paso 2 form markup (example values only) and that the reference design folder is untouched (`git status` shows this change's edits only under `www/` and `openspec/`).

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
