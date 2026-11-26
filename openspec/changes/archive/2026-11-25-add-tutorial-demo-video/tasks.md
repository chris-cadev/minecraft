# Tasks

## 1. Demo assets

- [x] 1.1 Encode `www/public/videos/demo-primer-dia.webm` (42.6 s, VP9 crf44, 768×432, no audio) from the original recording and verify it is under 4 MB, `ffprobe` reports a single video stream with no audio, duration ≈42.6 s, and the first extracted frame shows clean gameplay with no pause menu.
- [x] 1.2 Encode `www/public/videos/demo-arbol.webm` (13.1 s, original 37.5–53.9 s) with the same settings and verify it is under 1.5 MB with no audio stream and duration ≈13.1 s.
- [x] 1.3 Extract both JPEG posters at quality 4 and verify each is under 80 KB and shows the intended frame (opening plains with the horse for the demo, oak log in hand for the FAQ cut).
- [x] 1.4 Verify the total payload of `www/public/videos/` with `du -ch` is under the 6 MB budget from the spec, and update proposal.md and design.md for the changed source (original recording instead of the GIFs) and CRF (44 instead of 42), so the recorded commands still regenerate the committed files.
- [x] 1.5 Update `www/public/README.md` to mention `videos/` and point at design.md for regeneration, and verify the README lists both video files.

## 2. Step 0 demo

- [x] 2.1 Replace the `.captura-marco` placeholder in `Tutorial.astro` Paso 0 with `<video controls preload="metadata" poster="…">` pointing at `demo-primer-dia.webm` and verify the rendered HTML has the video element with no `autoplay` and no audio track.
- [x] 2.2 Rewrite the Paso 0 `figcaption` in Spanish so it describes the footage actually shown, and verify it no longer promises "vista del spawn con casas de amigos".
- [x] 2.3 Add the `.captura-video` rules to `guias.css` and verify the video renders full-width at 16:9 with no horizontal overflow at both 390px and 960px viewport widths.

## 3. FAQ gameplay cut

- [x] 3.1 Insert a `<figure class="captura">` holding `demo-arbol.webm` inside the "Nunca jugué, ¿me voy a perder?" `<details>` in `RulesFaq.astro`, before the YouTube button paragraph, and verify the clip appears with its poster when the entry is expanded.
- [x] 3.2 Add a Spanish caption naming only what the cut shows, and verify it does not promise a crafting table or a first night.
- [x] 3.3 Verify with `git diff` that the YouTube button, its `<dialog>`, and the dialog script are unchanged, and that activating the button still opens the embedded video as before.

## 4. Integration checks

- [x] 4.1 Run `npm run build` in `www/` and verify it succeeds and `dist/client/videos/` contains both `.webm` files and both `.jpg` posters.
- [x] 4.2 Serve the built site and verify that loading the home page requests only the poster and video metadata before play, and that pressing play starts silent in-place playback without navigating away.
- [x] 4.3 Load the page with JavaScript disabled and verify both videos still show poster and native controls, and the YouTube link still navigates normally.
- [x] 4.4 Run `openspec validate add-tutorial-demo-video` and verify it reports the change as valid with all four artifacts present.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
