# Design

## Context

See proposal.md (Why). Reference source of truth: `www/Visually-Stunning-Fully-Responsive-Spanish-language-Minecraft/` (`index.html` 400 lines, `admin.html` 98 lines, `styles.css` 279 lines, tokens in `:root`). `DESIGN-HANDOFF.md` mandates screen-file-first fidelity and token extraction before coding; `DESIGN-MANIFEST.json` marks `index.html` as launcher-overview and `admin.html` as a separate screen. Current `www/` has no Astro app. Prior change `add-minecraft-www-site` defines delivery (compose build, mise push to `restry:5000`, labserv001 run) — this change only covers the parity port.

## Goals / Non-Goals

**Goals:**
- Astro SSR app visually indistinguishable from the reference at all handoff viewports.
- `index.html` sections → Astro routes/components; `admin.html` → separate `www/admin/` route group.
- Static placeholders wired to real SQLite-backed form + review flows with identical visual states.

**Non-Goals:**
- No redesign or new sections beyond what the reference shows; no new brand tokens.
- No delivery/container work (covered by prior change); no automatic game-server writes.

## Decisions

1. **Astro multi-page mapping, screen-file-first.** `index.html` sections become `src/pages/index.astro` composed of components (`Header`, `Hero`, `ServerGrid`, `Discord`, `Tutorial`, `RulesFaq`, `WhitelistForm`); `admin.html` becomes `src/pages/admin/` routes (never merged into the public page). Rationale: honors manifest screen-file policy; keeps public/admin boundaries. Alternative (single page + `/admin` conditional render) rejected — violates handoff separation rule.
2. **Tokens first: extract `styles.css` `:root` variables into `src/styles/tokens.css` + `global.css`, then components.** Palette (`--fondo`, `--superficie`, `--verde`, `--ambar`, ...), `--radio:6px`, `--font-display: Silkscreen`, `--font-body: Inter`, `--ancho:1120px`, focus-ring and selection styles ported verbatim before any component work. Rationale: handoff forbids substituting framework-default theme values.
3. **Server cards data-driven, style-frozen.** Card markup/CSS copied from reference; only text content comes from `SERVERS_JSON` parsed at request time (invalid JSON → Spanish empty state + logged error, page still 200). Rationale: satisfies env-driven requirement from prior change without altering pixels.
4. **Shared SQLite data-access module (`src/lib/db`) used by both the public form endpoint and `admin/` routes; DB file at `/data/whitelist.db` (WAL mode).** Public POST inserts `pending` rows; admin updates status/note. Rationale: one schema, single-writer discipline (`www` inserts, admin updates), survives restarts via volume.
5. **Admin auth via env Basic Auth; admin routes in dedicated `admin/` folder with own layout.** Rationale: matches "separate local folder" request; keeps admin styles sharing tokens but isolated navigation.

## Risks / Trade-offs

- [Risk] Reference uses Google Fonts (Silkscreen/Inter) via CDN → offline/labserv001 builds may block → Mitigation: self-host woff2 in `public/fonts` with identical stacks.
- [Risk] Static reference form has no backend states beyond confirmation → new error/loading states could break parity → Mitigation: derive them from existing `.confirmacion`/validation styles, keep class names.
- [Risk] Two Astro route groups + one SQLite file → concurrent write contention → Mitigation: WAL mode + short transactions; admin updates are rare and manual.
- [Risk] Archive ordering with `add-minecraft-www-site` (same capability paths) → Mitigation: archive prior change first, then this one.

## Migration Plan

Greenfield port: scaffold Astro, extract tokens, build public routes top-to-bottom (header → hero → servers → discord → tutorial → rules/FAQ → form), then `admin/` routes, then wire SQLite. Validate with side-by-side screenshots at 390/820/1440px against reference. Rollback: reference folder untouched, so delete generated `www/src` and re-plan.

## Open Questions

- None blocking. Deferrable: exact `SERVERS_JSON` seed entries for first deploy; admin credential values (env-only, set on labserv001).
