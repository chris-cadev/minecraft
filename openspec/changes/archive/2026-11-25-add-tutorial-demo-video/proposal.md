# Proposal

## Why

Step 0 of the tutorial ("¿Qué es esto que vamos a hacer?") and the FAQ entry for players who never played both promise what the game looks like, but only render empty placeholder boxes ("Aquí irá captura"). A friend who has never touched Minecraft has no sense of the game before committing 30 minutes to installing it. We now have real footage of a first session — 9 clips, 43 seconds, first person, walking the spawn plains to chopping the first log — that fills exactly that gap.

## What Changes

- Encode `~/screenrecording-2026-11-25_15-07-51.mp4` (2560×1440, 60 fps, 54 s, with an AAC track that is discarded) into two **silent WebM/VP9** files at 768×432, crf44, played at 125 % to keep the timings this change was scoped against: a 42.6 s full walkthrough (3.77 MB) and a 13.1 s "chop the tree, get the wood" cut (0.82 MB), plus two JPEG posters (67 KB). Trims the pause menu visible in the first 0.667 s. The 9 GIFs first lined up as the source turned out to be this same recording sped up to 125 %, so the original is used directly for much better quality.
- Replace the Paso 0 placeholder box in `Tutorial.astro` with an inline `<video controls preload="metadata" poster>` — no autoplay, no audio — and a Spanish caption describing the actual footage (the current caption promises "vista del spawn con casas de amigos", which these clips do not show).
- Add the 13 s cut inside the FAQ `<details>` "Nunca jugué, ¿me voy a perder?" as a `<figure class="captura">`, **alongside** the existing YouTube dialog button, not replacing it: the YouTube video covers crafting table and first night, which these clips never reach.
- Add responsive video styling next to the existing `.captura` styles in `guias.css`.

Deliberate trade-offs:

- **WebM only, no MP4 fallback.** Keeps the repo and the download small; Safari on iOS older than 17.4 (iPhone 8/X on iOS 16) will show the poster without playback. Accepted by decision.
- **Deviation from reference design parity**, same class as the existing FAQ dialog deviation: the reference shows empty placeholder boxes, this change puts real media in them.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `www-site`: adds a requirement for tutorial demo media — silent WebM in the Paso 0 placeholder, a short cut in the beginner FAQ, poster-first no-autoplay behavior, and a Spanish caption that matches the footage.

## Impact

- New committed assets under `www/public/videos/` (4.65 MB); repo grows from 1.6 MB.
- `www/src/components/Tutorial.astro` (Paso 0 figure), `www/src/components/RulesFaq.astro` (FAQ details), `www/src/styles/guias.css`.
- The 241 MB source recording stays outside the repo; the ffmpeg commands are recorded in design.md so the assets stay reproducible.
- No server, API, or whitelist changes. No change to the YouTube dialog behavior already specified in `www-site`.
