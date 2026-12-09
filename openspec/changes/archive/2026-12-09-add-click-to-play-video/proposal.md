# Proposal

## Why

The two demo WebM clips are the only media on the home page without a designed interaction: images got the Lightbox and the YouTube link got a dialog, but the videos still render raw browser chrome — seek bar, volume, speed, PiP, fullscreen — in a visual language that belongs to a different design system than the site's dark tokens. The behavior also has no owner: every media slot that fills in later (`fill-tutorial-web-capturas` is filling ten of them) would need the same treatment re-decided each time.

## What Changes

- New `www/src/components/VideoPlayer.astro`: an include-once progressive enhancer mounted in `layouts/Base.astro` beside `Lightbox`, following the same contract (include once, JS upgrades what it finds, no-JS changes nothing). It finds every `video.captura-video`, removes the `controls` attribute, wraps the element in a positioning container, and injects one full-frame `<button>`.
- Interaction: the button covers the whole frame in both states and only swaps its accessible name (`Reproducir vídeo` ↔ `Pausar vídeo`). Clicking anywhere plays or pauses; returning to the poster state on `ended` needs no new code. Deliberately absent: seek bar, volume (the files carry no audio track), playback speed, fullscreen, duration display, and pausing sibling videos. No-JS visitors keep the native controls; a `video` `error` event skips that instance so the existing "degrades gracefully" behavior survives.
- Remove the duration wording from both Spanish `figcaption`s (`Vídeo de 42 segundos: …` and `Vídeo de 13 segundos: …`), so no duration appears in words or in the player.
- **BREAKING (visual)**: `--radio` goes from `6px` to `4px` in `styles/tokens.css`, shifting every rounded surface on the public site at once — cards, buttons, `details`, form fields, nav links, the Lightbox, the YouTube dialog, `.captura img`, `.captura-video`. The token file's standing "no new values / every visual change comes from the reference" header note is rewritten to record this as an owned decision. The admin surface (`admin.css`, which hardcodes its own `6px`) is untouched.
- The YouTube dialog in `RulesFaq.astro` stays byte-for-byte untouched — it is modal, external, and already specified.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `www-site`: the step-0 demo video requirement changes from "native playback controls" to a custom click-to-play control with the poster-first and graceful-failure behavior preserved; the visual-parity requirement's radii clause changes from reference radii to an owned `4px` token, recorded as a documented deviation in the same class as the existing FAQ dialog deviation.

## Impact

- New file `www/src/components/VideoPlayer.astro`; one import and one mount in `www/src/layouts/Base.astro`.
- `www/src/styles/tokens.css` — `--radio` value and header comment. Nothing else in `styles/` needs editing: `.captura-video` and `.captura img` already read `var(--radio)`, so they follow the token.
- `www/src/components/Tutorial.astro` and `www/src/components/RulesFaq.astro` — one `figcaption` line each. Their video markup is unchanged.
- Sequencing: the step-0 requirement text being modified currently lives in the unarchived `add-tutorial-demo-video` delta, not in main specs. That change should archive first so this one modifies an existing requirement rather than racing it.
- No server, API, asset, or dependency changes; no new page weight (the button and wrapper are a few hundred bytes of DOM added by script).
