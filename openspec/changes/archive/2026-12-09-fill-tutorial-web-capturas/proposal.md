# Proposal

## Why

The tutorial on the home page still renders empty dashed placeholder boxes ("Aquí irá foto…") for steps 1 and 3, so a friend following the guide cannot see what the download page or the Java installer look like. Two of those slots (Foto 1A · Descarga, Foto 1E · Java) depict web pages we can capture for real with Playwright today; the other seven show the Minecraft launcher and in-game menus, which Playwright cannot reach and stay empty until someone provides real screenshots. For Paso 2 a static screenshot of the form would be the weakest option of all: we already own the form, so the guide can show it live instead of a photo of it.

## What Changes

- Add **Playwright** as a dev dependency of `www` plus a repeatable capture script (`www/scripts/capturas.mjs`, wired as `npm run capturas`) that produces two committed PNGs in `www/public/capturas/`:
  - `paso1-descarga-minecraft.png` — the official minecraft.net download page (Foto 1A).
  - `paso1-java-temurin.png` — the Temurin/adoptium releases page (Foto 1E).
- Extract the whitelist form markup and its styles out of `WhitelistForm.astro` into a new reusable component `WhitelistFormCard.astro` (props: `errores`, `valores`, `prefijo`), so the same form can be rendered twice on one page without duplicating DOM ids. `WhitelistForm.astro` (the `#whitelist` section) and the 400 error page keep their current ids and behavior because they use the default empty prefix.
- Replace the Foto 1A and Foto 1E `.captura-marco` boxes in `www/src/components/Tutorial.astro` with real `<img>` figures (Spanish `alt`, explicit `width`/`height`, `loading="lazy"`, `figcaption` rewritten to describe the actual screenshot), matching the Paso 4 figures.
- Replace the Captura 2 screenshot slot in Paso 2 with a live instance of `WhitelistFormCard` (`prefijo="paso2-"`): the visitor can fill and submit the real form right there, hitting the same `POST /api/whitelist` flow (400 with errors preserved, 303 to `/#confirmacion`). Delete `paso2-formulario-relleno.png` and its capture step — the image is no longer part of the page.
- Keep the seven game-client placeholders (Foto 1B, 1C, 1D, 3A, 3B, 3C, 3D) exactly as they are — dashed box + caption — and record in the script's header comment which slots are fillable and why the rest are not, so the next person does not re-litigate the decision.
- Regenerating the two images requires network access; the committed PNGs are the source of truth (same convention as the existing Paso 4 captures).

Deliberate trade-offs:

- **Illustrative scope is limited to real web sources.** No mock launcher or in-game screens are fabricated; those slots keep the honest "Aquí irá foto" box until a player supplies a real screenshot.
- **Two live forms on one page.** Paso 2 and the `#whitelist` section become two entry points to the same endpoint. Accepted: it removes a redundant photo, shortens the path to "pide whitelist" from the tutorial, and costs nothing server-side (same validation, same single `pending` row per submission).
- **Live-site captures can drift.** minecraft.net and adoptium.net redesign over time; the script is re-runnable so a refresh is a single command, and the committed PNG keeps the page working offline.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `www-site`: adds requirements for tutorial step 1–3 media — the two web slots filled with real, script-generated screenshots, the Paso 2 slot rendering the reusable whitelist form itself, and the seven launcher/in-game slots that intentionally keep the placeholder box.

## Impact

- `www/package.json` — new `playwright` dev dependency and `capturas` script; `www/package-lock.json`.
- New `www/scripts/capturas.mjs` (Playwright driver: one run → two PNGs).
- New `www/public/capturas/paso1-descarga-minecraft.png` and `paso1-java-temurin.png`; `paso2-formulario-relleno.png` removed (it was added earlier in this same change).
- New `www/src/components/WhitelistFormCard.astro`; `www/src/components/WhitelistForm.astro` shrinks to section + aside + confirmation; `www/src/components/Tutorial.astro` gains the import and swaps three figures.
- `www/README.md` — capture section updated to two images and the live-form decision.
- No changes to `guias.css` (`.captura img` rules already exist), to `POST /api/whitelist`, to the admin flow, or to the reference design files. The main form keeps its exact ids, so the 400 error page and the `#confirmacion` redirect behave as before.
