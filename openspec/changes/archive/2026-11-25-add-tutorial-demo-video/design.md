# Design

## Context

See proposal.md (Why). The tutorial already renders every media slot as `<figure class="captura">` holding a dashed `.captura-marco` placeholder box plus a Spanish `figcaption`; `www/src/styles/guias.css` owns those styles and is imported by both `Tutorial.astro` and `RulesFaq.astro`. The beginner FAQ already has a working `<dialog>` + `<iframe>` pattern for the YouTube video with a no-JS link fallback, and its `<details>` copy is untouched by this change.

`www/public/` already serves committed static assets verbatim (6 woff2 fonts), Astro's image service is the noop entrypoint, and nothing in the build processes media — a file dropped in `www/public/videos/` is copied to `dist/client` as-is.

Source media is `~/screenrecording-2026-11-25_15-07-51.mp4`: 2560×1440, 60 fps, H.264 at 35 Mbps, 54.0 s, with an AAC stereo track that is discarded. The 9 GIFs first proposed as the source (`~/projects/minecraft-demo-examples/`, 135 MB, 960×540, 15 fps, palette-quantised to 256 colours) turned out to be **this same recording sped up to 125 %** — verified against two independent landmarks: the pause menu closes at 0.4–0.6 s in the original vs 0.2–0.4 s in the GIFs, and Minecraft's advancement toast lasts its natural 5 s (t18–t23) in the original but only 4 s in the GIFs; 54.0 × 0.8 = 43.2 s, matching their 43.13 s total. The original is used directly instead, keeping the 125 % speed so the durations already agreed for this change are preserved.

## Goals / Non-Goals

**Goals:**
- Put real footage in the two slots that describe gameplay (step 0 and the beginner FAQ).
- Keep the page weight flat for every visitor who does not press play.
- Keep the committed assets regenerable from the source clips.

**Non-Goals:**
- Replacing or re-encoding the YouTube beginner tutorial.
- An MP4 or AV1 fallback source.
- Autoplaying/ambient video in the hero.
- Filling the step 1–4 placeholders — those need launcher and chat screenshots, not gameplay.
- A transcode step in the build, a video CDN, or lazy-loading JavaScript.

## Decisions

1. **WebM/VP9 only, no MP4 fallback.**
   Measured on the real deliverable — the 42.6 s step-0 file, encoded from the original recording at 768×432, comparing at equal *perceptual* quality (4× zoom on the leaf/sky boundary), not equal CRF number:

   | Setting | Size | Quality vs MP4 |
   |---|---|---|
   | Original recording | 241 MB | — |
   | MP4 H.264 crf28 | 5.10 MB | reference |
   | **VP9 crf44** | **3.77 MB** | **equal** |
   | VP9 crf42 | 4.39 MB | equal, wasteful |
   | VP9 crf45 | 2.45 MB* | worse, grass smears |

   \* measured earlier on the GIF source; re-tuned to crf44 for the original because a clean 1440p source carries more detail per frame than a 256-colour GIF, so the same CRF costs more bits.

   crf44 is the point where VP9 matches the MP4 for **26 % less**. crf42 was rejected on the real source: 4.39 MB, visibly indistinguishable from crf44 at 3× zoom but past the 4 MB per-file target. Alternatives considered: **MP4** (rejected — 26 % heavier at the same quality); **AV1 in WebM** (measured earlier at 2.98 MB on the GIF source, but Safari decodes AV1 only on Apple silicon, so it would still need a second file — no net win); **WebM + MP4 `<source>` pair** (rejected by decision — doubles the committed payload for a browser share of iPhone 8/X stuck below iOS 17.4). Recorded as an accepted trade-off in proposal.md.

2. **Encode settings: crf44, 768×432, 24 fps, 125 % speed, `-an`.**
   `-b:v 0` is required or libvpx-vp9 ignores CRF and rate-controls instead. `-row-mt 1 -cpu-used 4` keeps the encode near a minute for 54 s of 1440p60 input. 24 fps is kept over the source's 60 fps because motion is resampled anyway and 24 fps avoids judder on panning shots. `-an` discards the source's AAC track — sound was explicitly ruled out for this demo.

3. **Speed and trim both run in the filter chain.**
   Two filters do the work, in this order:
   - `trim=start_frame=40` drops the first 0.667 s of the 60 fps source, where the pause menu is still open (verified frame-by-frame: visible at 0.0/0.2/0.4 s, gone by 0.6 s). Input `-ss` is not used because filter-order matters more than seek speed here.
   - `setpts=(PTS-STARTPTS)*0.8` applies the 125 % speed, reproducing the timing of the GIFs the change was scoped against. This is what turns 53.3 s of trimmed footage into the 42.6 s deliverable.

   The FAQ cut uses `trim=start=37.5:end=53.916` instead of a frame index, because its in-point is a content moment (arriving at the tree) rather than a fixed offset; 16.417 s × 0.8 = 13.13 s.

4. **Two files, not nine.**
   One 42.6 s walkthrough for step 0 (original 0.667–54.0 s), one 13.1 s cut for the FAQ (original 37.5–53.9 s: arriving at the tree → breaking the log → first oak log in hand). Nine files would mean nine requests and a gallery UI the reference design does not have. Committed result: **3.77 MB + 0.82 MB + 67 KB of posters = 4.65 MB**, inside the 6 MB budget.

5. **Poster-first, no autoplay, native controls.**
   `<video controls preload="metadata" poster="…">` fetches only the poster plus metadata until the visitor presses play, so an unplayed demo costs ~67 KB instead of 3.77 MB. No script is involved, so playback works with JavaScript disabled — unlike the dialog pattern, which needs it. Posters are JPEG frames pulled at quality 4 straight from the encoded WebM so they match the video exactly: the opening plains view with the horse for step 0, the oak log in hand for the FAQ cut. The obvious alternative for the FAQ — the frames where the log is actually being broken (output 3.0–4.2 s) — were rejected: they are dark, near-full-frame close-ups of wood that read as a brown smear at thumbnail size.

6. **Markup placement.**
   - `Tutorial.astro` Paso 0: keep the `<figure class="captura">`, swap the inner `.captura-marco` div for the `<video>`, and rewrite the `figcaption`.
   - `RulesFaq.astro`: insert a new `<figure class="captura">` inside the existing `"Nunca jugué, ¿me voy a perder?"` `<details>`, after the intro paragraph and before the YouTube button paragraph. The `<dialog>`, its script, and the button stay byte-for-byte unchanged.
   - `guias.css`: add `.captura-video{width:100%;aspect-ratio:16/9;display:block;border-radius:var(--radio);background:#000;border:1px solid var(--borde-claro)}` beside the existing `.captura` rules.

7. **Caption copy describes the footage, not the placeholder.**
   Step 0's caption currently promises "vista del spawn con casas de amigos", which these clips do not show. The replacement states what is actually on screen (walking the plains, finding a tree, taking the first wood). The FAQ clip gets its own caption naming only what it shows, because the surrounding copy promises a crafting table and a first night the clips never reach.

## Risks / Trade-offs

- [Risk] Safari on iOS below 17.4 cannot decode WebM → the visitor sees the poster and no playback → Mitigation: the caption still explains the content, and the decision is recorded in proposal.md; adding an MP4 `<source>` later is a two-file change with zero page-weight cost.
- [Risk] The `www-site` visual-parity requirement claims the full Spanish copy from `index.html`, and the step-0 `figcaption` may be reference copy → Mitigation: the ADDED requirement states the caption must describe the actual footage, recorded as a documented deviation in the same class as the existing FAQ dialog deviation.
- [Risk] ~4.6 MB of committed binary in a repo that is 1.6 MB today → Mitigation: one-time add of already-compressed media; no re-encoding history in git.
- [Risk] FAQ copy promises "hacer mesa y sobrevivir la primera noche", which the 13 s cut does not show → Mitigation: copy left untouched, clip captioned only for what it shows; the YouTube video still covers the rest.
- [Risk] The 241 MB source recording lives outside the repo and could be lost → Mitigation: the exact ffmpeg commands below regenerate everything from it; parking it in the repo is deliberately out of scope, and the GIFs that were derived from it remain in `~/projects/minecraft-demo-examples/` as a second copy of the same footage.
- [Risk] The source carries an AAC track; a future editor could encode with sound by omitting `-an` → Mitigation: `-an` is explicit in every recorded command and `ffprobe` is part of the asset verification.

## Migration Plan

Assets land before the markup references them, so no request can 404: commit order is `www/public/videos/` → `guias.css` → `Tutorial.astro` + `RulesFaq.astro`. Deploy through the existing `www` build (`npm run build`, then the docker image); no data, no API, no env change. Rollback is a plain revert of the commit — the video files are inert static assets.

Regeneration commands (recorded per the payload-budget requirement):

```bash
SRC=~/screenrecording-2026-11-25_15-07-51.mp4
cd <repo>/www

# Step 0 — 42.584 s, 3,766,244 bytes
ffmpeg -y -i "$SRC" \
  -vf "trim=start_frame=40,setpts=(PTS-STARTPTS)*0.8,scale=768:-2,fps=24" \
  -an -c:v libvpx-vp9 -crf 44 -b:v 0 -row-mt 1 -deadline good -cpu-used 4 \
  -pix_fmt yuv420p public/videos/demo-primer-dia.webm

# FAQ cut — 13.125 s, 819,910 bytes
ffmpeg -y -i "$SRC" \
  -vf "trim=start=37.5:end=53.916,setpts=(PTS-STARTPTS)*0.8,scale=768:-2,fps=24" \
  -an -c:v libvpx-vp9 -crf 44 -b:v 0 -row-mt 1 -deadline good -cpu-used 4 \
  -pix_fmt yuv420p public/videos/demo-arbol.webm

# Posters — JPEG quality 4, pulled from the encoded WebM so they match exactly
ffmpeg -y -i public/videos/demo-primer-dia.webm -frames:v 1 -q:v 4 public/videos/demo-primer-dia.jpg
ffmpeg -y -ss 6.6 -i public/videos/demo-arbol.webm -frames:v 1 -q:v 4 public/videos/demo-arbol.jpg

# Verify: one stream each and no audio, total inside the 6 MB budget
ffprobe -v error -show_entries stream=codec_type -of csv=p=0 public/videos/*.webm
du -ch public/videos/*
```

## Open Questions

- Exact wording of the two Spanish captions — deferred to implementation, bounded by the spec rule that each must describe what the footage actually shows.
- Whether to park the source GIFs inside the repo later (e.g. `docs/demo-src/`) — out of scope here; the recorded commands cover regeneration in the meantime.
