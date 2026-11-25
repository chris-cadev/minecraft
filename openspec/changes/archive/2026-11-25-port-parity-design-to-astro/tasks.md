# Tasks

## 1. Tokens and Astro scaffold

- [x] 1.1 Scaffold the Astro SSR app in `www/` (config, `src/pages`, `src/components`, `src/styles`, `public/`) without touching the reference folder and verify `npm run dev` serves a blank home page.
- [x] 1.2 Extract reference tokens verbatim into `src/styles/tokens.css` + `global.css` (palette, Silkscreen/Inter stacks, radius, widths, focus/selection states; self-host fonts) and verify a token audit page shows every reference color and type style.
- [x] 1.3 Document the reference-to-Astro file map (reference file → Astro route/component) in `www/README.md` and verify every reference section has a mapped owner component.

## 2. Public site parity (index.html → Astro)

- [x] 2.1 Build Header/Hero/section components top-to-bottom (cabecera, heroe, servidores shell, discord, tutorial, normas, FAQ) with reference Spanish copy and verify side-by-side against `index.html` at 1440px with no missing section.
- [x] 2.2 Implement responsive behavior (stacking, nav, card grid, fluid type) matching the reference and verify at 390px, 820px, and 1440px with no horizontal overflow.
- [x] 2.3 Wire server cards to `SERVERS_JSON` parsed at request time (reference card markup, empty-state message in Spanish, invalid JSON logs error and still returns 200) and verify with 0, 1, and 3 configured servers.
- [x] 2.4 Preserve accessibility semantics (skip link, heading order, visible focus, form labels) and verify with a keyboard-only pass plus an automated axe/lighthouse check with no new violations vs the reference.

## 3. Whitelist form + SQLite wiring

- [x] 3.1 Create the shared SQLite module (requests table, WAL mode, `/data/whitelist.db` path) with insert/update helpers and verify with a unit test covering insert → pending → approve round-trip.
- [x] 3.2 Port the reference whitelist form section with Spanish validation (required + format, values preserved, field-level errors, confirmation state) wired to a POST endpoint that stores `pending` rows with timestamp + client IP and verify invalid input stores nothing while valid input creates exactly one row.
- [x] 3.3 Document the request fields and DB location/backup in `www/README.md` and verify the documented env var and DB path match the implementation.

## 4. Separate admin folder (admin.html → Astro)

- [x] 4.1 Build the `admin/` route group (own layout, pending-requests table matching `admin.html`, shared tokens) reading the same SQLite database and verify it lists seeded pending requests with full reviewer context.
- [x] 4.2 Add env Basic Auth to all `admin/` routes plus approve/reject actions with optional note (approved/rejected leave the pending list with timestamp + note) and verify unauthenticated access is denied while an authenticated approve/reject round-trips in the DB.
- [x] 4.3 Document the admin review workflow (URL, auth env, approve/reject steps, manual in-game whitelisting) in `www/README.md` and verify each documented step works as written.

## 5. Parity verification

- [x] 5.1 Run the full parity check (screenshots vs reference at 390/820/1440px, copy diff of Spanish text, form + admin end-to-end with restart persistence, no game-server calls on approval) and verify every spec scenario passes before requesting review.
- [x] 5.2 Video FAQ embebido en diálogo (desvío documentado de la paridad): el botón abre `<dialog>` con embed `youtube-nocookie` en autoplay sin salir de la página, cerrar detiene el video y devuelve el foco, y sin JS el enlace sigue yendo a YouTube; verificar con click real en Chromium (CDP) que el diálogo abre/cierra y el iframe solo carga al abrir.
- [x] 5.3 Estado en vivo en tarjetas (Java SLP + Bedrock RakNet, timeout 2.5s, caché 30s): "En línea · N/M" o "Sin respuesta" sin romper la página; verificado contra Hypixel (24k jugadores) y con los 2 túneles configurados mostrando fallback elegante.
- [x] 5.4 Fallback NetherNet: Bedrock que ignora RakNet pero acepta TCP muestra "En línea" sin conteo; verificado con stallion-schools:19132 (online) + stallion-hard (0/20) en la página.
- [x] 5.5 Conteo compartido: la tarjeta Bedrock sin conteo hereda el del primer Java en línea (mismo backend); verificado: ambas tarjetas muestran "En línea · 0/20".
- [x] 5.6 Tarjetas compactas en pestañas por backend (radio CSS sin JS, botón Copiar con fallback a selección manual, `backend` agrupa Java+Bedrock para el conteo); verificado con click real: cambio de pestaña y copiado funcionan.
- [x] 5.7 Puerto siempre explícito en la dirección visible y copiable (`host:puerto`, usando el defecto 25565/19132 si no se configura); verificado en las 4 tarjetas.
