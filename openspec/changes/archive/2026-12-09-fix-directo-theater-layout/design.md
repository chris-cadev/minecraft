# Design

## Context

See `proposal.md` (Why) and `specs/www-stream/spec.md` (contract). Current state:
- `www/src/pages/directo.astro`: `portada` + `.contenedor` (1120px max) wrapping `StreamEmbed`; `DestacadosChat` below.
- `www/src/components/StreamEmbed.astro`: `.directo { grid 1.65fr/1fr }`, `.directo-chat { align-content: start }` with `iframe height:100%` on indefinite parent -> 480px fallback, desync.
- Tokens in `tokens.css` (`--ancho:1120px`, `--radio:4px`), layout in `global.css` (`.contenedor`, `.seccion`), guide pattern in `plugins.astro`/`support.astro`. SSR per-request `parent` from `Astro.url.hostname`; `TWITCH_CHANNEL` runtime-only.

## Goals / Non-Goals

**Goals:**
- Player-first theater on `/directo` only; landing `Directo.astro` teaser untouched.
- Pure CSS/markup fix + compact bar; zero new deps, zero Twitch API, zero ingest/DB change.
- Keep a11y contract: skip-link, single H1, iframe titles, focus-visible, reduced-motion.

**Non-Goals:**
- Live badge via Twitch API (deferred, same as `add-twitch-stream-embed`).
- Chat moderation feed redesign (`DestacadosChat` stays below stage, stacked).
- Copy rewrite (owned by `improve-wording-microcopy` 3.2 — coordinate, don't duplicate).

## Decisions

1. **Stage breaks out of `.contenedor`, page keeps it elsewhere.**
   Rationale: only the watch block needs full width; header/footer/offline card stay in 1120px rhythm. New `.directo-escenario` wrapper with `max-width: 1600px; margin-inline: auto; padding-inline: 24px` on the section, player grid inside. Alternative: raise `--ancho` globally — rejected, would stretch every guide page.
2. **Compact live bar replaces `portada` on this page only.**
   Rationale: frees ~250px vertical, keeps context + escape hatch (Fitts: one large secondary target). Reuses `.kicker`/`.btn` tokens, adds `.directo-barra` flex row (status dot + title left, actions right, wraps on mobile). Alternative: keep portada — rejected, pushes player below fold (the reported bug).
3. **Grid 2.2fr/1fr desktop, stacked mobile; definite height for 100%.**
   Rationale: fixes root cause — `.directo-chat` becomes `display:grid; align-content:stretch` with `min-height:0`, player `aspect-ratio:16/9` defines row height, chat iframe `height:100%; min-height:480px` now resolves. Breakpoint keeps existing `960px` to match site. Alternative: `calc(100vh-64px)` sticky chat — rejected, breaks `.seccion` rhythm and hides destacados.
4. **Fallback link stays in normal flow, not absolute overlay.**
   Rationale: current `.directo-ayuda` absolute-bottom hides behind iframe or shows as thin strip when blocked. Rescue text moves to a shared full-width row below the grid (`grid-column:1/-1`), so the player box holds video only and the chat can stretch to the same row height. Empty boxes hide without JS via `:empty` (server renders them with no whitespace); the injected iframes make them non-empty. Alternative: per-box help below each frame — rejected, it made `.directo-reproductor` taller than the video and left chat `height:100%` resolving against an indefinite height.
5. **No `parent` or ingest change.**
   Rationale: `Astro.url.hostname` per-request already handles Cloudflare vs local; `ensureChatIngest` untouched.

## Risks / Trade-offs

- [Risk] 1600px stage looks sparse on ultrawide with offline card -> Mitigation: cap stage, center; offline card stays in `.contenedor` 640px max.
- [Risk] Twitch `parent` mismatch after proxy -> Mitigation: reuse existing hostname derivation; verify on labserv001 domain + local.
- [Risk] Copy conflict with `improve-wording-microcopy` -> Mitigation: keep strings identical in this change; wording pass rebases after.
- [Trade-off] Exception to portada pattern — documented here as watch-page exception, not a new global pattern.

## Migration Plan

Fresh layout on one route. Rollout: deploy www, check `/directo` with channel set/empty, JS on/off, 390px + 1440px, adblock on. Rollback: revert two files (`directo.astro`, `StreamEmbed.astro` styles).

## Open Questions

- None blocking. Deferrable: whether `DestacadosChat` later becomes tabs with chat on mobile — out of scope here.
