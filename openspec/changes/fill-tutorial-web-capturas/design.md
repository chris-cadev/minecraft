# Design

## Context

`www/src/components/Tutorial.astro` renders every tutorial media slot as `<figure class="captura">`. Two slots (Foto 1A, Foto 1E) depict web pages; seven (Foto 1B–1D, 3A–3D) depict the Minecraft launcher and in-game menus, which only exist inside the game client; one (Captura 2) depicts our own whitelist form. The two Paso 4 figures show the target end state for images: `<img src="/capturas/….png" alt="…" width height loading="lazy">` plus a caption, styled by the existing `.captura img` rules in `www/src/styles/guias.css`. The form itself lives in `www/src/components/WhitelistForm.astro` (section `#whitelist` + form card + aside + confirmation) and is also rendered by `SolicitudPagina.astro` through `AstroContainer` for the 400 error page, which passes `errores`/`valores`. `www/test/lightbox.test.mjs` already drives a system `/usr/bin/chromium` over CDP, so a browser is available on this machine. See proposal.md for motivation and `specs/www-site/spec.md` for the behavior contract.

## Goals / Non-Goals

**Goals:**

- One command that regenerates the two web-derived PNGs into `www/public/capturas/`.
- The Foto 1A and Foto 1E figures render real images with accurate Spanish alt/caption, matching the Paso 4 markup pattern.
- Paso 2 shows the real, submittable whitelist form — one component, rendered twice, no duplicated DOM ids.
- The seven game-client slots stay untouched and clearly documented as pending.

**Non-Goals:**

- Fabricating launcher or in-game images (mocks, illustrations, AI-generated art).
- Capturing anything from the running game server or the admin panel.
- Automating captures in CI (the run needs network; it stays a manual, committed-asset workflow).
- Changing `POST /api/whitelist`, the 400 error page, or the `#confirmacion` redirect.
- Editing the reference design folder (`Visually-Stunning-…/index.html`), which is read-only source of truth.

## Decisions

**D1 — Playwright as a `www` dev dependency, driving the system Chromium.**
Add `playwright` to `www` devDependencies and launch it with `executablePath: '/usr/bin/chromium'` (env-overridable, same convention as `lightbox.test.mjs`'s `CHROME_NODE`), so no `playwright install` browser download is required and machines with only system Chromium work. Alternative considered: extending the raw-CDP harness in `www/test/lightbox.test.mjs` — rejected: that harness is a test-specific debugging client, and the user asked for Playwright; Playwright's auto-waiting and element screenshots make a capture script short and readable. Alternative: `playwright-core` — rejected: identical browser control but `playwright` brings the test runner and docs for free at negligible extra size once the browser is the system one.

**D2 — Script lives at `www/scripts/capturas.mjs`, exposed as `npm run capturas`.**
One script, two captures (Foto 1A and Foto 1E), non-zero exit on any failure so a partial run is obvious. The script header lists the two fillable slots, the Paso 2 slot that is now a live form instead of an image, and the seven that stay pending (Foto 1B, 1C, 1D, 3A–3D) with the reason, keeping the decision next to the code that touches it. Alternative considered: separate scripts per image — rejected: two browser launches for one file each is slower and doubles the maintenance surface.

**D3 — Capture targets:**

| Slot | Source | Capture |
|---|---|---|
| Foto 1A | `https://www.minecraft.net/es-es/download` | 1920×1080 viewport shot after load + dismiss consent overlays |
| Foto 1E | `https://adoptium.net/temurin/releases/` | same |
| Captura 2 | — | **not an image any more**: the live `WhitelistFormCard` instance in Paso 2 (see D6) |

**D4 — Deterministic output: fixed 1920×1080 viewport, `deviceScaleFactor: 1`, `locale: 'es-ES'`, `reducedMotion: 'reduce'`.** Matches the intrinsic size convention the Paso 4 figures declare, keeps the two new files consistent, and makes diffs meaningful when a capture is regenerated. Each capture retries once on navigation failure before exiting non-zero.

**D5 — Committed PNGs are the source of truth; the script is a regeneration tool.** The site never fetches these images at runtime, so a redesign of minecraft.net does not break the page — it only means the next `npm run capturas` produces a fresher image. Alternative considered: generating images at build time — rejected: it makes every build depend on third-party sites and on network access.

**D6 — Extract the form into `WhitelistFormCard.astro` with a `prefijo` prop instead of photographing it.**
Move the `<form class="tarjeta-form">` markup and its scoped styles (`.tarjeta-form`, `.campo`, `.ayuda`, `.error-campo`) into a new component taking `errores`, `valores` and `prefijo` (default `''`). Every DOM id is built as `${prefijo}nombre`, `${prefijo}error-nombre`, … — `WhitelistForm.astro` and the 400 error page keep `prefijo=''`, so their ids (`nombre`, `contacto`, `motivo`, `error-nombre`, `error-contacto`, `confirmacion`) are byte-identical to today; Paso 2 renders `prefijo="paso2-"` so both forms coexist with unique ids and working `<label for>` pairs. Styles move with the markup because Astro scopes `<style>` to the component's own template: leaving `form.tarjeta-form` behind would silently drop the card styling.
Alternatives considered and rejected: (a) **screenshot of the form** — a dead image of a control the reader could have used, and it goes stale whenever the copy changes; (b) **`<iframe>` of `/#whitelist`** — a second document, focus/scroll and no-JS problems, and it needs a URL that renders only the section; (c) **duplicate the markup inline in `Tutorial.astro`** — two copies of the copy and validation to keep in sync, which is exactly what "reusable" is meant to avoid.

**D7 — Both forms share one endpoint, unchanged.** The card keeps `action="/api/whitelist" method="post"`, so a submission from Paso 2 gets the same validation, the same 400 error page (`SolicitudPagina` via `AstroContainer`) and the same 303 to `/#confirmacion`. No server code changes; the error page still renders the section form with the original ids.

## Risks / Trade-offs

- [minecraft.net or adoptium blocks headless browsers / shows a consent wall] → Capture with a Spanish `es-ES` locale and a normal user agent, dismiss cookie banners explicitly (`.cc-btn.cc-allow`, "Aceptar…"), retry once, and fail loudly; a headed run is the fallback.
- [Third-party pages drift and the committed PNG becomes stale] → Accepted (documented in the proposal); regeneration is one command, and the captions describe the pages generically enough to survive redesigns.
- [Playwright adds a dependency and lockfile churn to `www`] → Dev-only, browser comes from the system, no postinstall download; `www/package.json` keeps its existing `allowScripts` posture.
- [Two forms on one page: two ways to create a `pending` row] → Same endpoint, same validation, one row per submission; the admin queue is unaffected. The alternative (a photo) was strictly worse for the reader.
- [Duplicate ids would break labels and `aria-describedby`] → Ids are prefixed per instance (`paso2-`), verified by an automated uniqueness check over the rendered page in the verification task.
- [Astro scoped styles stop matching once the form markup moves] → The form's `<style>` block moves into `WhitelistFormCard.astro` with the markup; verified visually in the Paso 2 figure and in the `#whitelist` section after the refactor.
- [Placeholder/filled mix looks inconsistent on the page] → Intentional and covered by the spec: filled slots are photographic or live, pending ones keep the dashed box and "Aquí irá foto" wording.

## Migration Plan

Purely additive plus one extraction: add dependency + script, add two PNGs, add `WhitelistFormCard.astro`, slim `WhitelistForm.astro` down to the section wrapper, swap three figures in `Tutorial.astro`. `paso2-formulario-relleno.png` is deleted in the same change that introduced it (it never shipped). Rollback = revert the three figures, inline the card back into `WhitelistForm.astro`, delete the script/PNGs/dev dependency. No data migration, no API or deploy changes; ids and endpoints are unchanged, so the 400 flow and `#confirmacion` keep working throughout.

## Open Questions

- None. (Whether the seven game-client slots get real screenshots later is out of scope here; the spec keeps them as placeholders until then.)
