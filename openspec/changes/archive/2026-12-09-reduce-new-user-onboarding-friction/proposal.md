# Proposal

## Why

A scripted first-time-player walkthrough of mc.chrislabs.net (Playwright, desktop + 390px mobile) confirmed the guide is followable but surfaced four friction points that can stall or mislead a novice exactly where the guide promises "te acompañamos si te atoras":

1. The hero checklist ("¿Qué necesitas? 5 cosas") never mentions a Discord account, yet Paso 1 sends the reader to pick "la versión que anunciamos en Discord" and Paso 2 promises the approval notice "por privado en Discord" — a circular dependency for someone who has not joined Discord yet.
2. Paso 1's CTA cluster shows a prominent "Descargar Java" button right above copy that says "Tranqui con Java: haz algo solo si el juego te lo pide". A novice who doesn't know what Java is clicks the button and lands on adoptium.net needlessly.
3. The seven tutorial screenshots are raw committed PNGs (180 KB–3.1 MB each, ~9.7 MB total, 1920–2560 px wide). Lazy loading protects first paint, but a phone-on-data reader downloads the whole payload while scrolling the guide the site itself recommends to mobile users.
4. At ≤820px every header nav link is `display:none` with no menu replacement, so Plugins, Directo and Whitelist are unreachable except by scrolling ~10 sections or finding the footer.

## What Changes

- Hero "¿Qué necesitas?" checklist gains a Discord item ("Una cuenta de Discord para avisos y quedadas", honest count "6 cosas"), closing the circular dependency before Paso 1.
- Paso 1 CTA cluster drops the "Descargar Java" button; the adoptium link stays only inside the conditional "¿Y Java? Solo en estos casos" note where it already exists today. No new link is invented.
- A compact row of in-page anchor chips (Cómo entrar · Servidores · Whitelist · Discord · FAQ) renders under the hero at narrow widths only (≤820px, where the nav is hidden); desktop keeps its existing nav. Chips reuse the site's existing chip/`etiqueta` styling; no JavaScript menu is added.
- Tutorial captures get a committed WebP rendition (~1280px wide) that `Tutorial.astro` references instead of the PNGs, plus a documented, reproducible conversion command (following the ffmpeg precedent of the demo-media budget). The source PNGs stay in the repo as the versioned truth. New payload budget: total ≤ 2 MB, each ≤ 500 KB.
- Polish (same components touched): the lightbox `<img>` no longer ships with an empty `src=""` attribute (it is set on open), so assistive tech doesn't announce a broken image.

Out of scope: the "casi vacío · 0/20" server-card wording (belongs to in-progress `add-presence-traffic-indicator`); any hamburger/JS menu; changes to whitelist forms or backend.

No **BREAKING** changes: static content and markup only, no API, schema, or route changes.

## Capabilities

### New Capabilities

None — this is landing-page behavior already owned by `www-site`.

### Modified Capabilities

- `www-site`: adds four requirements — Discord in the beginner prerequisites, conditional-only Java guidance in Paso 1, mobile anchor-chip navigation when the header nav is hidden, and a tutorial-capture payload budget with reproducible conversion. The lightbox `src` polish is an implementation detail under the existing lightbox/UI behavior, not a new requirement.

## Impact

- **Site code**: `www/src/components/Hero.astro` (checklist + new chip row), `www/src/components/Tutorial.astro` (drop Java button, swap 7 `<img src>` to WebP, add `width`/`height`), `www/src/components/Lightbox.astro` (empty-src fix), possibly `www/src/layouts/Base.astro` if chips live outside Hero.
- **Assets/tooling**: `www/public/capturas/*.webp` added; `www/scripts/capturas.mjs` gains or is paired with a documented conversion step; conversion command recorded in the script header (same pattern as the video ffmpeg note).
- **Tests**: `www/test/` UI suite (Playwright, existing `test:ui` pattern) gets assertions for the chip row at 390px, absence of the Java button in the CTA cluster, and capture file sizes.
- **No impact** on server/whitelist APIs, Stripe flows, presence indicator, or admin.
