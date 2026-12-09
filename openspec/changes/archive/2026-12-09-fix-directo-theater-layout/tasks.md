# Tasks

## 1. Theater stage markup and styles

- [x] 1.1 Replace `portada` with compact live bar in `www/src/pages/directo.astro` (kicker + H1 + Abrir/Volver actions) and verify `astro check`/`tsc --noEmit` passes and H1 + skip-link remain singular
- [x] 1.2 Add full-width stage wrapper (max ~1600px) around `StreamEmbed` in `directo.astro` keeping offline card in `.contenedor`, and verify offline (empty channel) still renders 200 with Spanish message and no iframes
- [x] 1.3 Fix `StreamEmbed.astro` grid to ~2.2fr/1fr desktop with `align-content: stretch`, definite row height from player `aspect-ratio`, chat iframe `height:100%` + min-height fallback, and verify at 1440px chat bottom aligns with player and neither collapses
- [x] 1.4 Move blocked-embed help link out of absolute overlay into normal flow below frames with 48px tap target, and verify with Twitch domains blocked the link is visible and keyboard-reachable
- [x] 1.5 Fix follow-up: player iframe must fill its whole div and chat must match player height — move rescue text to a shared full-width row (`directo-rescate`, `grid-column:1/-1`) so `directo-reproductor` holds video only and `directo-chat` stretches to the same row; hide empty boxes without JS via `:empty`; verified `npm run build` + live `/directo` checks + truly-empty SSR output
- [x] 1.6 Fix root cause of small iframes: Astro scopes `iframe` with `data-astro-cid` which JS-created iframes never carry, so sizing rules never matched — use `:global(iframe)` in the three sizing rules; verified served CSS now shows `iframe` without cid requirement and `npm run build` passes

## 2. Responsive and accessibility pass

- [x] 2.1 Stack player above chat below 960px with no horizontal overflow at 390px, and verify via devtools widths 390px and 1440px plus `npm run build` succeeds
- [x] 2.2 Preserve iframe titles, focus-visible, reduced-motion, and button token styles in the new bar/stage, and verify keyboard tab order (skip-link → bar actions → player → chat fallback) with no focus loss

## 3. Integration verification

- [x] 3.1 Verify matrix: channel set + JS on (player+chat side by side), JS off (plain Twitch link, 200), channel empty (offline card), adblock on (fallback link visible), and record results in the change
- [x] 3.2 Confirm no env/ingest/DB changes and copy untouched for `improve-wording-microcopy` rebase, and verify `git status` shows only `directo.astro` + `StreamEmbed.astro` (+ stage utility if added)
