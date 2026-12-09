# Tasks

## 1. Prerequisite ordering

- [x] 1.1 Archive `add-tutorial-demo-video` (all 15 tasks are complete and its own workflow follow-up calls for it) so its *"native playback controls"* text lands in `openspec/specs/www-site/spec.md`, and verify `openspec validate add-click-to-play-video` no longer prints the `MODIFIED failed for header "### Requirement: Tutorial demo video in step 0" - not found` INFO line.

## 2. Browser test harness

- [x] 2.1 Extract the Chromium/CDP plumbing now inlined in `www/test/lightbox.test.mjs` (site build, `astro preview` startup, browser spawn, `ev`/`clic`/`tecla` helpers, `ok` reporter, teardown) into a shared `www/test/harness.mjs`, and verify `npm run test:ui` still reports the same lightbox checks passing with no console exceptions.

## 3. Video enhancer

- [x] 3.1 Create `www/src/components/VideoPlayer.astro` with the `Principios HCI aplicados:` header block (design decision 7) and a script that discovers every `video.captura-video`, removes its `controls` attribute, wraps it in a runtime positioning container, and injects one full-frame `<button>` whose accessible name swaps between `Reproducir vídeo` and `Pausar vídeo`; wire click-to-toggle, `ended` → paused presentation, `error`/`canPlayType` → skip that instance entirely, and a caught `play()` rejection → revert, then verify `npm run build` succeeds and `grep -c 'captura-video" controls' dist/client/index.html` still returns 2 (the attribute must ship in markup; only the script strips it).
- [x] 3.2 Import and mount `<VideoPlayer />` in `www/src/layouts/Base.astro` beside `<Lightbox />`, and verify `npm run build` succeeds and the built home page references the bundled enhancer module exactly once.
- [x] 3.3 Drop the duration prefixes from both Spanish captions — `Vídeo de 42 segundos: …` in `Tutorial.astro` Paso 0 and `Vídeo de 13 segundos: …` in `RulesFaq.astro` — keeping the footage description, and verify `grep -r "segundos:" www/src` returns nothing while both `figcaption`s still describe what is on screen.

## 4. Radius token

- [x] 4.1 Change `--radio:6px` to `--radio:4px` in `www/src/styles/tokens.css` and rewrite its header comment to record 4px as an owned decision instead of a verbatim reference extraction, and verify `grep -n "radio\|referencia" www/src/styles/tokens.css` shows only the new value and the new note, with no `6px` left in the file.
- [x] 4.2 Confirm the admin surface is untouched and `admin.css` still hardcodes its own `6px`, and verify `git diff --stat` shows no changes under `www/src/pages/admin/` or `www/src/styles/admin.css`.

## 5. Video test suite and documentation

- [x] 5.1 Create `www/test/video.test.mjs` on the shared harness covering: with JS the `controls` attribute is gone and exactly one full-frame button exists per video; with script execution disabled both videos keep `controls`; a real coordinate click toggles play/pause and swaps the accessible name; the badge returns after `ended`; neither the player nor either caption states a duration; the video and a card both compute `border-radius: 4px`; and no console exceptions — then add a `test:ui:video` script, point `test:ui` at both suites, and verify `npm run test:ui` reports every check passing.
- [x] 5.2 Document `npm run test:ui` in `www/README.md` (it is currently undocumented) with what each suite covers and the `chromium`/`CHROME_NODE` requirement, and verify the documented command runs exactly as written.

## 6. Integration checks

- [x] 6.1 Run `npm test` and `npm run build` in `www/` and verify both pass with the new component and token.
- [x] 6.2 Serve the built site and verify that before pressing play only the poster and video metadata are requested, that clicking either clip plays silently in place without navigation, and that at 390px and 1440px the page has no horizontal overflow.
- [x] 6.3 Run `openspec validate add-click-to-play-video --strict` and verify it exits 0 with no INFO or warning lines.
- [x] 6.4 Verify `git status` shows changes only under `www/` and `openspec/`, with the reference design folder and `www/public/videos/` untouched.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
