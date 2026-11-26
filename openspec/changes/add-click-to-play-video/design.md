# Design

## Context

See proposal.md — Why. The pieces this design builds on:

- `Lightbox.astro` is the house precedent for a cross-cutting media behavior: mounted once in `layouts/Base.astro`, it discovers existing markup (`figure.captura > img`), adds its affordances with JS only, documents its reasoning under a `Principios HCI aplicados:` header comment, and changes nothing when JS is off.
- Both video call sites — `Tutorial.astro` Paso 0 and the `"Nunca jugué, ¿me voy a perder?"` entry in `RulesFaq.astro` — render the same shape: `<figure class="captura">` → `<video class="captura-video" controls preload="metadata" poster="…">` → `<figcaption>`. `guias.css` owns `.captura-video`.
- `styles/tokens.css` carries `--radio: 6px` under a header stating that no new values may be introduced and every visual change must come from the reference design. That reference folder is not present in this checkout, so the verbatim-extraction claim in that header is the only record of where 6px came from.
- The requirement text this change modifies lives in the **unarchived** `add-tutorial-demo-video` delta, not in `openspec/specs/www-site/spec.md`. `openspec validate` already reports: *"Archive would refuse this delta … not found."*

## Goals / Non-Goals

**Goals:**
- Give both clips one designed, token-consistent interaction with an owner, so the ten media slots `fill-tutorial-web-capturas` is filling inherit the behavior for free.
- Preserve every guarantee the existing specs make: poster-first loading, no autoplay, no audio, graceful degradation, no-JS playback.
- Keep call-site markup byte-identical — the enhancer's whole contract is that it upgrades what is already there.

**Non-Goals:**
- Seek, volume, speed, PiP, fullscreen, duration display, or pausing sibling videos.
- Touching the YouTube dialog, the Lightbox, or any `<img>` figure's behavior.
- Re-encoding or re-postering the committed WebM/JPEG assets.
- The admin surface (`admin.css`), which is a separate light-theme design with its own hardcoded radii.

## Decisions

1. **Include-once enhancer over a markup component.** An alternative `<VideoPlayer src pie … />` component would render the figure and button server-side with explicit props. Rejected: the two call sites already own their `<figure>`/`<figcaption>` markup, the button must be suppressed without JS anyway, and the enhancer reuses the Lightbox contract verbatim — same mount point, same discovery-by-selector model, same "sin JS no cambia nada" guarantee. Cost accepted: the button exists only after script runs.

2. **One full-frame `<button>` that never leaves the DOM.** It covers the video in both states and swaps only its accessible name (`Reproducir vídeo` ↔ `Pausar vídeo`). Alternatives considered:
   - *Separate play overlay + click handler on the `<video>`* — rejected: two elements to keep in sync, and focus jumps off a hidden overlay when playback starts.
   - *`aria-pressed` on a fixed-name button* — rejected: a state change read as "not pressed" is vaguer than an explicit "Pausar vídeo" for the same action.
   
   Consequences that make this the right shape: click-to-pause needs no handler on the `<video>`; focus never moves, so Enter/Space always work and the global `:focus-visible` amber outline lands on the frame and doubles as a playing-state cue; `ended` returns to the badge with no new code.

3. **The script wraps the `<video>` in a positioning container.** The button cannot be a child of `<video>` (its content model allows fallback content only), and positioning it against `figure.captura` would make it cover the `figcaption` too. Alternative: add `position:relative` to `.captura` in `guias.css` — rejected as a wider blast radius (every placeholder and image figure) for no gain. The wrapper is created at runtime, so call sites stay untouched; it carries no background or border of its own, only `inset:0` positioning.

4. **`controls` is removed by script, never by markup.** Without JS the attribute survives and the visitor gets the browser's own player — the one place a seek bar still appears, which is the correct progressive-enhancement trade. Alternative: markup without `controls` plus a duplicated `<video controls>` inside `<noscript>` — rejected (two elements, two metadata fetches, two posters to keep in sync). Accepted cost: a brief flash of native chrome before the bundled module script executes; the poster is visible throughout, so nothing shifts.

5. **Failure paths skip the instance instead of decorating a dead player.** On `error` at the `<video>` (which fires once `<source>` selection exhausts, covering undecodable WebM on old iOS Safari) the script leaves that element exactly as shipped — `controls` intact, no wrapper, no button — preserving the existing *"Media failure degrades gracefully"* scenario. `canPlayType('video/webm')` returning empty is checked first as a cheap pre-filter. A rejected `play()` promise (should not occur on a user gesture) reverts to the paused presentation rather than leaving a playing-looking frame.

6. **Radius: one token, one file.** `--radio: 6px → 4px` in `tokens.css` and nothing else — `.captura img`, `.captura-video`, cards, buttons, `details`, form fields, nav links, the Lightbox and the YouTube dialog all read `var(--radio)`, so they follow. The play button uses `var(--radio)` too, otherwise the focus ring would draw square corners over a rounded frame. The token file's header comment is rewritten to record 4px as an owned decision rather than a reference extraction. Rejected alternatives: 4px on the video only (leaves figures internally inconsistent) and 4px on media only (leaves the same inconsistency between a 4px video and a 6px Lightbox image). The hardcoded `4px` code chips and `:focus-visible` radius now coincide with the token instead of duplicating it; normalizing them to `var(--radio)` is cosmetic and deferred.

7. **HCI block in the component header**, matching `Lightbox.astro`: affordance (▶ badge, `cursor:pointer`, hover-brighten; faint ⏸ on hover while playing so the hidden action is discoverable), Fitts (whole frame is the target, badge ≥56px), immediate feedback (no transition delay, `:active` press on the badge), status visibility (badge = paused, motion = playing, badge returns on `ended`), consistency (same tokens, ≥44px, reduced-motion guard), error prevention (no scrubber to mis-tap on touch; pause is always reversible), tolerance (`play()` caught, `error` skips), and no-JS. Any fade added to the badge is disabled under `prefers-reduced-motion`.

8. **Duration leaves the captions.** The `figcaption`s open with `Vídeo de 42 segundos: …` and `Vídeo de 13 segundos: …`; both prefixes are dropped, leaving the footage description intact — which is all the spec requires of those captions.

## Risks / Trade-offs

- [Risk] The home page scrolls horizontally by 3 px at 390 px: seven `<li>` in `PluginsTeaser.astro`'s `ul.lista-extras` reach x=393.4 in a 342 px column. Cause is `.lista-extras li{display:flex;gap:10px}` — ~8 flex items of gaps plus unbreakable `<code>` chips (`/sethome`, `/home`, `/homes`) give a min-content width of 369.4 px. That component belongs to the in-progress `add-gameplay-plugins` change (`index.astro` gained `<PluginsTeaser />` and `<LaunchersLibres />` after this change was planned), and `border-radius` never affects layout, so `--radio: 4px` is unrelated → Mitigation: out of scope here by decision; task 6.2 verifies 390 px and 1440 px **excluding `#plugins`** (0 offenders), and this entry is the handoff for that change to fix its own component — likely `flex-wrap:wrap` or letting the row shrink (`min-width:0`) instead of `display:flex` on the `li`.
- [Risk] Archive refuses the step-0 MODIFIED delta while `add-tutorial-demo-video` is pending → Mitigation: **resolved in task 1.1** — that change was archived first, and `openspec validate --strict` now exits 0 with no INFO line.
- [Risk] Global radius change shifts ~45 surfaces and rewords a parity requirement → Mitigation: one-line revert (`--radio` plus the header comment); the deviation is recorded in the delta in the same class as the FAQ dialog.
- [Risk] Removing `controls` also removes fullscreen and volume → Mitigation: accepted by decision — the clips are 13–42 s, silent, 768×432 and explicitly "only representative"; fullscreen would be a blurry upscale.
- [Risk] While playing there is no visible glyph, so the pause affordance relies on convention and hover → Mitigation: pausing immediately restores the badge, so the state is never ambiguous after the first interaction; touch users discover it on first tap.
- [Risk] Native controls flash before the script runs → Mitigation: accepted; the module script executes right after parse and the poster paints first, so there is no layout shift.
- [Risk] Two pending changes edit the same requirement text → Mitigation: strict ordering in tasks.md, plus a final `openspec validate --strict` gate.

## Migration Plan

1. Archive `add-tutorial-demo-video` (its own workflow follow-up already calls for this), which lands *"native playback controls"* into `openspec/specs/www-site/spec.md`.
2. Land this change: `VideoPlayer.astro` → mount in `Base.astro` → caption edits → `tokens.css`. No assets, no build-config, no dependency changes; `npm run build` is the only gate beyond the manual checks in tasks.md.
3. Rollback is a plain revert: the component unmounts, `controls` reappears from markup, and `--radio` returns to 6px.

## Open Questions

- Whether to normalize the hardcoded `4px` (code chips, `:focus-visible`, `PluginsTeaser` chip) to `var(--radio)` now that the token equals it. Cosmetic only; does not affect specs, approach, or task breakdown.
