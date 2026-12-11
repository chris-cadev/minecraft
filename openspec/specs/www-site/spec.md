# www-site Specification

## Purpose

Production Astro website that looks and reads exactly like the approved static reference design, so players get the same Spanish guide experience with real dynamic data behind it.

## Requirements

### Requirement: Visual parity with the reference design
The system SHALL reproduce the reference visual system (color tokens, Silkscreen display + Inter body type, spacing rhythm, radii, card and button styles) and the full Spanish copy from `index.html` across all public sections, with rounded corners governed by the owned `--radio: 4px` token rather than the reference's radii. The donation section is an additional approved deviation: it shows meta bar, donor list, and a single donate button, with the form isolated in a modal dialog (no-JS fallback page keeps the same styles).

#### Scenario: Public page matches reference
- **WHEN** a visitor opens the home page at desktop width
- **THEN** the system shows the reference header, hero, server cards, Discord, tutorial, rules, FAQ, and whitelist sections with matching layout and copy

#### Scenario: Responsive behavior preserved
- **WHEN** a visitor opens the site at 390px width
- **THEN** the system shows the same content stacked without horizontal overflow, matching the reference responsive behavior

#### Scenario: Radius token applies across the public surface
- **WHEN** a visitor views any rounded element on a public page — cards, buttons, form fields, `details`, media figures, dialogs
- **THEN** each renders at the 4px `--radio` token, while the admin surface keeps its own independent styling

#### Scenario: Donation section shows button not inline form
- **WHEN** a visitor reads `#donar` without opening the dialog
- **THEN** the system shows the meta bar, donor list, and donate button with amount and month, without visible nick inputs

### Requirement: Section and navigation parity
The system SHALL expose every reference section (empezar, servidores, discord, tutorial pasos, normas, preguntas, whitelist, donar) with working in-page navigation and preserved heading hierarchy and skip-link. The site footer SHALL also link to the standalone pages `/support`, `/privacy-policy`, and `/terms-of-service`. The donar dialog SHALL trap focus, return focus on close, and fall back to `/donar` without JavaScript.

#### Scenario: Anchor navigation works
- **WHEN** a visitor clicks the Servidores nav link
- **THEN** the system scrolls to the servers section without a full page reload failure

#### Scenario: Heading hierarchy preserved
- **WHEN** an assistive technology parses any public page
- **THEN** the system presents one top-level heading followed by hierarchical section headings matching the reference order

#### Scenario: Footer links to support and legal pages
- **WHEN** a visitor reads the footer on any public page
- **THEN** the system shows links to `/support`, `/privacy-policy`, and `/terms-of-service` alongside the existing secondary links

#### Scenario: Donation dialog navigation
- **WHEN** a visitor opens and closes the donation dialog
- **THEN** the system moves focus into the dialog on open and returns it to the activating button on close without changing the page URL

### Requirement: Live server status on cards
The system SHALL show per-world activity from the presence writer as a captioned graph with the current inside/capacity numbers, plus a per-transport live dot (green when reachable, plain "Sin respuesta" when not), rendered from the newest recorded sample without blocking the response on a live probe. A 0-player sample shows "En línea · 0/20", never "Sin respuesta". Before hydration the card SHALL show an accessible loading shell, never a zero count. Without JavaScript the cards show their addresses with a static neutral status line. A failed read SHALL never break the page.

#### Scenario: Reachable server shows players
- **WHEN** the newest sample for a configured server reports 3/20 players
- **THEN** the system shows "En línea · 3/20" on its card

#### Scenario: Empty server is not unreachable
- **WHEN** the newest sample for a configured server reports 0/20 players
- **THEN** the system shows "En línea · 0/20" and not "Sin respuesta"

#### Scenario: Unreachable server degrades gracefully
- **WHEN** a configured server has no successful probe in its newest sample
- **THEN** the system shows "Sin respuesta" on its card and the page still returns 200

#### Scenario: Rendering does not wait on a probe
- **WHEN** a visitor opens the home page
- **THEN** the system renders the badge from the recorded sample without blocking the response on a live probe

#### Scenario: Bedrock NetherNet reachable without player counts
- **WHEN** a Bedrock server ignores the RakNet ping (NetherNet transport) but accepts TCP on its port
- **THEN** the system shows "En línea" without player counts instead of "Sin respuesta"

#### Scenario: Bedrock shares its backend Java count
- **WHEN** a Bedrock card has no counts of its own and a Java server is online with counts
- **THEN** the system shows the Java counts on the Bedrock card too (same backend)

#### Scenario: Graph explains itself at a glance
- **WHEN** a first-time visitor looks at a world block
- **THEN** the system shows a short visible caption naming what the graph measures, without needing assistive technology

#### Scenario: First paint shows a loading shell, not a zero
- **WHEN** a visitor opens the landing before the presence data arrives
- **THEN** the card shows the server address plus an accessible loading indicator and no player count

#### Scenario: No JavaScript still gets the guide
- **WHEN** a visitor opens the landing with JavaScript disabled
- **THEN** the page returns 200 with the full guide content and the cards show their addresses with a static neutral status line

### Requirement: FAQ beginner video embedded in dialog
The system SHALL open the beginner video in an on-page dialog with embedded playback instead of navigating away (documented deviation from the reference, which links out to YouTube). The embed loads only when opened and playback stops on close; the plain YouTube link stays as the no-JS fallback.

#### Scenario: Open video without leaving
- **WHEN** a visitor activates "Ver: Minecraft para principiantes en YouTube"
- **THEN** the system opens a dialog with the embedded video autoplaying, without navigating away

#### Scenario: Closing stops playback
- **WHEN** a visitor closes the dialog
- **THEN** the system stops playback and returns focus to the activating button

#### Scenario: No JavaScript fallback
- **WHEN** a visitor with JavaScript disabled activates the link
- **THEN** the system follows the plain YouTube link (existing behavior)

### Requirement: Tutorial demo video in step 0
The system SHALL render the step-0 demo of "¿Qué es esto que vamos a hacer?" as a silent WebM video inside the tutorial's placeholder figure, with a poster image, a single click-to-play control covering the whole frame in place of native playback controls, and a Spanish caption describing the actual footage. It SHALL NOT autoplay, SHALL NOT carry an audio track, and SHALL NOT state the clip's duration anywhere.

#### Scenario: Placeholder replaced by the demo
- **WHEN** a visitor opens the home page at desktop width
- **THEN** step 0 shows the demo video with its poster and a Spanish caption in place of the empty placeholder box, with no audio track and no automatic playback

#### Scenario: Visitor starts playback
- **WHEN** a visitor activates the video's play control
- **THEN** the video plays silently in place, without navigating away or opening a dialog

#### Scenario: Clicking the frame toggles playback
- **WHEN** a visitor clicks anywhere on the video while it is paused or playing
- **THEN** playback starts or pauses in place and the control's accessible name changes between "Reproducir vídeo" and "Pausar vídeo"

#### Scenario: No duration is shown
- **WHEN** a visitor reads the player or its caption
- **THEN** neither the control nor the caption states how long the clip is

#### Scenario: Poster-first loading
- **WHEN** a visitor loads the page but never plays the demo
- **THEN** the browser downloads no video bytes beyond metadata, only the poster image

#### Scenario: Media failure degrades gracefully
- **WHEN** the video file fails to load or the browser cannot decode WebM/VP9
- **THEN** the figure still shows its poster and caption, the custom control is not applied, and the rest of the page renders unaffected

#### Scenario: Without JavaScript
- **WHEN** a visitor with JavaScript disabled loads the page
- **THEN** the video keeps the browser's native playback controls and remains playable

### Requirement: Gameplay cut in the beginner FAQ
The system SHALL show a short silent gameplay cut inside the FAQ entry "Nunca jugué, ¿me voy a perder?", using the same click-to-play control as the step-0 demo, and presented alongside the existing YouTube dialog button without altering that dialog's behavior.

#### Scenario: Clip available in the FAQ entry
- **WHEN** a visitor expands the "Nunca jugué, ¿me voy a perder?" entry
- **THEN** the gameplay cut is shown with its poster next to the existing YouTube button

#### Scenario: Same control as the step-0 demo
- **WHEN** a visitor clicks the FAQ clip's frame
- **THEN** it plays or pauses in place with the same control and accessible-name behavior as the step-0 demo

#### Scenario: Existing dialog unchanged
- **WHEN** a visitor activates "Ver: Minecraft para principiantes en YouTube"
- **THEN** the dialog opens and embeds the YouTube video exactly as specified by the FAQ beginner video requirement

### Requirement: Demo media payload budget
The system SHALL keep all committed demo media below 6 MB total, as silent WebM/VP9 files with JPEG posters, and SHALL record the ffmpeg command that produced them so the assets stay reproducible outside the repository.

#### Scenario: Committed payload within budget
- **WHEN** the demo assets are added to the repository
- **THEN** the two videos and their posters together stay under 6 MB, with no audio track in either file

#### Scenario: Assets reproducible from source
- **WHEN** the source clips change or are lost
- **THEN** the recorded ffmpeg command regenerates the committed WebM files at the same settings

### Requirement: Tutorial step 1 web slots show real screenshots
The two Paso 1 slots whose subject is a web page — Foto 1A (minecraft.net download) and Foto 1E (Temurin/Java download) — SHALL render a real screenshot image instead of the dashed placeholder box, with Spanish `alt` text and a caption describing what the image shows, regenerable by a repeatable script that writes the committed PNGs under `/capturas/`.

#### Scenario: Foto 1A shows the download page
- **WHEN** a visitor opens the home page and reaches Paso 1, path "Si compraste el juego"
- **THEN** the Foto 1A figure shows a screenshot of the official Minecraft download page with descriptive Spanish alt text and no dashed placeholder box

#### Scenario: Foto 1E shows the Java page
- **WHEN** a visitor reaches the "¿Y Java?" block of Paso 1
- **THEN** the Foto 1E figure shows a screenshot of the Temurin/Java download page with descriptive Spanish alt text

#### Scenario: Images load without layout shift
- **WHEN** a visitor scrolls the tutorial to these figures
- **THEN** each image is lazy-loaded and declares explicit intrinsic dimensions so the surrounding text does not jump while it loads

#### Scenario: Captures are reproducible
- **WHEN** a maintainer runs the documented capture command with network access
- **THEN** the script rewrites both PNGs at a fixed viewport and locale and exits non-zero if any capture fails

### Requirement: Tutorial step 2 renders the reusable whitelist form
Paso 2 SHALL render the whitelist form itself — the same fields, copy, validation and submission endpoint as the `#whitelist` section — as a second instance of a shared form component with its own DOM id prefix, instead of a screenshot of it. Submitting it SHALL follow the same flow as the main form: 400 with an error page preserving the values on invalid input, 303 to `/#confirmacion` with one new `pending` row on valid input.

#### Scenario: The form works in place
- **WHEN** a visitor fills the Paso 2 form with a valid nick and contact and activates "Pedir acceso"
- **THEN** it POSTs to `/api/whitelist` like the main form and lands on `/#confirmacion` with a single new `pending` row

#### Scenario: Invalid input shows the same errors
- **WHEN** a visitor submits the Paso 2 form with a nick that fails the pattern
- **THEN** the response is the same 400 error page with the Spanish message and the submitted values preserved

#### Scenario: Ids stay unique across both forms
- **WHEN** an assistive technology parses the home page while both forms are rendered
- **THEN** every `id` is unique and each label is associated with its own field, because the Paso 2 instance uses an id prefix

#### Scenario: The main section behaves exactly as before
- **WHEN** a visitor uses the `#whitelist` section or follows a `/#confirmacion` redirect after submitting either form
- **THEN** the section's field ids, error ids and confirmation block behave as they did before this change

### Requirement: Launcher and in-game slots keep their placeholders
The seven slots whose subject is the Minecraft launcher or the in-game UI — Foto 1B, 1C, 1D and Foto 3A, 3B, 3C, 3D — SHALL continue to render the dashed placeholder box with its Spanish caption ("Aquí irá foto…"), because they cannot be captured from a web source; no fabricated or mock image SHALL be placed in them by this workflow.

#### Scenario: Placeholder boxes remain for game-client slots
- **WHEN** a visitor reads Paso 1 and Paso 3 of the tutorial
- **THEN** each of Foto 1B, 1C, 1D, 3A, 3B, 3C and 3D still shows the dashed `.captura-marco` box with its original Spanish caption

#### Scenario: Filled slots and empty slots are distinguishable
- **WHEN** a visitor compares the filled slots with the pending ones
- **THEN** the filled slots show a photographic screenshot or the live form while the pending ones show the dashed box and the "Aquí irá foto" wording, so it is obvious which images are still missing

### Requirement: Discord invite goes through the shortcut

The system SHALL point every public Discord invite call-to-action to the internal `/discord` shortcut instead of a hard-coded `discord.gg` URL.

#### Scenario: Homepage Discord button uses the shortcut

- **WHEN** a visitor opens the home page
- **THEN** the Discord section call-to-action links to `/discord`, not to a hard-coded invite URL

#### Scenario: Invite rotates without code changes

- **WHEN** the operator changes only `DISCORD_INVITE_URL` and restarts the www service
- **THEN** the system sends visitors to the new invite via `/discord` with no code edit

### Requirement: Custom 404 page for unknown public routes
The system SHALL serve a Spanish custom 404 page with the reference visual system for unknown public routes, returning HTTP 404 with noindex and links back to real content.

#### Scenario: Unknown path shows the custom 404
- **WHEN** a visitor opens an unknown public path such as `/ruta-que-no-existe`
- **THEN** the system responds with HTTP status 404 and shows a single `h1` "Página no encontrada", a short explanation, and links to `Volver al inicio`, `Cómo empezar`, `Discord`, `Plugins` y `Soporte` inside the standard `Base` + `Header` + `Footer` layout

#### Scenario: Noindex and no-JS rendering
- **WHEN** a visitor or crawler loads the 404 page with JavaScript disabled
- **THEN** the system includes `robots` `noindex, nofollow`, renders all content without JS, and applies the same optional Umami snippet as `Base` (no tracking when env is missing)

#### Scenario: Responsive and accessible baseline
- **WHEN** a visitor opens the 404 page at 390px width or with assistive technology
- **THEN** the system shows the content stacked without horizontal overflow, with skip-link, one top-level heading, and preserved heading order matching the site convention

#### Scenario: Admin and API behavior unchanged
- **WHEN** a request targets `/admin/*` or `/api/*`
- **THEN** the system keeps the current middleware and API behavior (Basic-auth 401, plain 404 for `PUBLIC_ONLY=1`, existing JSON responses) and does NOT render the custom 404 page

### Requirement: Tutorial step 3 slots show real screenshots

The three Paso 3 slots whose subject is the in-game UI — Foto 3A (main menu with Multiplayer), Foto 3B (Play Multiplayer with Add Server) and Foto 3C (Add Server address form) — SHALL render the real screenshots provided in the repository root instead of the dashed placeholder box, with Spanish `alt` text and a caption describing what the image shows. The published 3C image SHALL NOT expose the real tunnel address nor OS notifications (sanitized copy under `www/public/capturas/`).

#### Scenario: Foto 3A shows the main menu

- **WHEN** a visitor reads Paso 3 block "3A · Abre Multijugador"
- **THEN** the figure shows the Minecraft Java Edition main menu with the Multiplayer button highlighted, with descriptive Spanish alt text and no dashed placeholder box

#### Scenario: Foto 3B shows the Add Server button

- **WHEN** a visitor reads Paso 3 block "3B · Pulsa Añadir servidor"
- **THEN** the figure shows the Play Multiplayer screen with the Add Server button highlighted, with descriptive Spanish alt text

#### Scenario: Foto 3C shows the address form sanitized

- **WHEN** a visitor reads Paso 3 block "3C · Pega la dirección y guarda"
- **THEN** the figure shows the Add Server form with the address field and Done button highlighted, with descriptive Spanish alt text, without the OS "Screenshot saved" notification and without a real server address (example/difuminado)

#### Scenario: Images load without layout shift

- **WHEN** a visitor scrolls the tutorial to these figures
- **THEN** each image is lazy-loaded and declares explicit intrinsic dimensions (2534×1384) so the surrounding text does not jump while it loads

### Requirement: Remaining launcher and in-game slots keep their placeholders

The four slots still without a real photo — Foto 1B (launcher version), Foto 1C (free launcher install), Foto 1D (nick field) and Foto 3D (join/whitelist message) — SHALL continue to render the dashed placeholder box with its Spanish caption ("Aquí irá foto…"); no fabricated or mock image SHALL be placed in them by this change. This narrows the previous seven-slot placeholder scope (which also covered 3A/3B/3C) down to these four.

#### Scenario: Placeholder boxes remain for slots without photo

- **WHEN** a visitor reads Paso 1 (1B/1C/1D) and Paso 3 block 3D
- **THEN** each of those four figures still shows the dashed `.captura-marco` box with its original Spanish caption

#### Scenario: Filled slots and empty slots are distinguishable

- **WHEN** a visitor compares Paso 3A/3B/3C with the pending slots
- **THEN** the filled slots show a photographic screenshot while the pending ones show the dashed box and the "Aquí irá foto" wording

### Requirement: Copy visible sin rayas comodín de IA
The system SHALL usar en todo el copy visible de `www/src` coma, punto, dos puntos o paréntesis en vez de la raya larga `—` o semirraya `–` como pausa genérica, y SHALL reservar `–` solo para rangos (`1–2 semanas`) y `—` solo como placeholder de dato vacío en tablas admin.

#### Scenario: Títulos sin raya larga
- **WHEN** un visitante lee el `<title>` de cualquier página pública (`index`, `support`, `plugins`, `directo`, `404`, legales)
- **THEN** el título separa nombre y sitio con `·` o `|` (ej. `Cómo jugar con nosotros · Guía privada Minecraft`) y no contiene `—`

#### Scenario: Listas y estados sin raya pausa
- **WHEN** un visitante lee `Donar`, `PluginsTeaser`, `plugins.astro` o avisos de versión
- **THEN** cada ítem usa coma, punto o dos puntos (`Casas sin límite: /sethome, /home`) y no usa `—` como conector entre cláusulas

#### Scenario: Excepciones permitidas
- **WHEN** se revisa `www/src` con grep de `—` y `–`
- **THEN** solo quedan `–` en rangos (`1–2`, `3–16`) y `—` en celdas admin vacías (`s.motivo || '—'`), sin otro uso en copy visible

### Requirement: Copy sin muletillas verbales de IA
The system SHALL evitar en el copy visible estructuras, verbos y adjetivos delatoras de IA, reescribiéndolos con verbo concreto o dato verificable y manteniendo tuteo, voz de grupo y glosario existentes.

#### Scenario: Sin estructuras delatoras
- **WHEN** se revisa todo `www/src` con grep insensible a mayúsculas
- **THEN** no aparecen `no solo… sino también`, `en resumen`, `en conclusión`, `en el mundo actual`, `en la era digital`, `cabe destacar`, `es importante tener en cuenta`, `sin lugar a dudas` en copy visible

#### Scenario: Sin verbos ni adjetivos comodín
- **WHEN** se revisa todo `www/src` con grep insensible a mayúsculas
- **THEN** no aparecen `fomentar`, `potenciar`, `optimizar`, `impulsar`, `abordar`, `profundizar`, `desbloquear`, `crucial`, `fundamental`, `esencial`, `robusto`, `integral`, `innovador`, `vibrante`, `holístico`, `fluido` en copy visible salvo en comentarios de código

#### Scenario: Conectores y tríadas acotados
- **WHEN** un visitante lee un bloque de ayuda o descripción
- **THEN** hay máximo un conector inicial (`Además`, `Asimismo`, `Por otro lado`, `Sin embargo`) por bloque y ninguna enumeración rítmica de tres adjetivos sin ejemplo concreto

### Requirement: Copy sin formato de chatbot
The system SHALL presentar listas, ayudas y vacíos con el formato del sitio y nunca con formato pegado de chatbot (negrita-etiqueta por viñeta, emojis como viñetas ni restos de conversación).

#### Scenario: Sin negritas-etiqueta ni emojis viñeta
- **WHEN** se revisa `www/src/components` y `www/src/pages`
- **THEN** ninguna lista usa `**Etiqueta:** valor` al inicio de cada viñeta ni emojis como marcadores de lista en copy visible

#### Scenario: Sin restos de conversación
- **WHEN** se revisa todo `www/src` con grep
- **THEN** no aparecen `¡Claro! Aquí tienes`, `¿Quieres que lo amplíe`, `¿Quieres que lo adapte`, ni `Como modelo de IA` en copy visible o comentarios renderizados

### Requirement: Beginner prerequisites include Discord
The system SHALL list a Discord account among the hero "¿Qué necesitas?" prerequisites so a first-time reader learns, before Paso 1, that the version announcement and the access notice both arrive through Discord; the displayed item count SHALL match the list.

#### Scenario: Discord appears in the checklist
- **WHEN** a visitor views the hero prerequisites list
- **THEN** the list includes a Spanish item naming Discord as needed for avisos and the count label matches the number of items shown

#### Scenario: No orphan Discord dependency before Paso 1
- **WHEN** a first-time reader reaches Paso 1 and reads "elige la última estable que anunciamos en Discord"
- **THEN** the reader has already seen Discord in the prerequisites list above

### Requirement: Java stays conditional in Paso 1
The system SHALL NOT offer a Java download as a primary choice in Paso 1; the adoptium link SHALL appear only inside the conditional "¿Y Java? Solo en estos casos" guidance, consistent with the copy that tells readers to touch Java only if the game asks.

#### Scenario: CTA cluster without Java button
- **WHEN** a visitor opens Paso 1 at desktop or mobile width
- **THEN** the choice cluster shows "Descargar Minecraft" and "Ver launchers gratis" but no "Descargar Java" button

#### Scenario: Java link still available where it is needed
- **WHEN** a reader reaches the conditional Java note and needs it
- **THEN** the note still contains the adoptium Temurin link and the same guidance text as before

### Requirement: Mobile anchor chips when header nav is hidden
The system SHALL render a row of in-page anchor chips below the hero whenever the header navigation links are hidden at narrow viewports, so the main destinations (cómo entrar, servidores, whitelist, discord, preguntas) remain reachable without scrolling or a JavaScript menu; at widths where the header nav is visible the chips SHALL be hidden.

#### Scenario: Chips visible on a phone
- **WHEN** a visitor opens the home page at 390px width
- **THEN** a chip row is visible below the hero and each chip's target section exists on the page with a matching id

#### Scenario: Chips hidden on desktop
- **WHEN** a visitor opens the home page at a width where the header nav links are visible
- **THEN** the chip row is not shown

#### Scenario: Chip tap targets
- **WHEN** a visitor taps a chip at 390px width
- **THEN** the tap target is at least 44px tall and the page scrolls to the target section

### Requirement: Tutorial capture payload budget
The system SHALL serve the tutorial step screenshots as compressed renditions totalling no more than 2 MB for the home page, with no single committed image over 500 KB, while keeping the full-resolution source screenshots versioned and recording the conversion command so each rendition is reproducible outside the repository.

#### Scenario: Compressed renditions served
- **WHEN** a visitor scrolls through all tutorial steps on the home page
- **THEN** every step screenshot displays and the total image bytes downloaded for the captures are 2 MB or less

#### Scenario: Renditions reproducible from sources
- **WHEN** a source screenshot is regenerated or lost
- **THEN** the recorded conversion command rebuilds the served rendition from the committed source at the same settings

### Requirement: Worlds intro scans line by line
The system SHALL present the worlds intro as short single-idea lines (whitelist by nick, address over Discord, Java and Bedrock enter alike) instead of one dense paragraph, keeping each keyword exactly once across the section.

#### Scenario: Intro reads in under ten seconds
- **WHEN** a visitor scans the worlds section
- **THEN** each intro line carries a single idea short enough to read at a glance

### Requirement: Thin global version notice
The system SHALL keep a single short global line with only the update warning once each world shows its own version, so the warning is not repeated per world.

#### Scenario: Warning appears once
- **WHEN** two worlds render with their own version lines
- **THEN** the system shows the no-update warning a single time for the whole section

### Requirement: Current stable announced as 26.3 with bonito cross-link
The system SHALL announce 26.3 as the current stable version wherever the guide names a version, and expose one contextual cross-link to `/bonito` that never blocks entering.

#### Scenario: Version texts show 26.3
- **WHEN** a visitor reads the Tutorial summary, Paso 1, EntradaRapida, Hero or RulesFaq version line
- **THEN** the system names 26.3 as the last stable announced on Discord instead of 1.21

#### Scenario: Bonito link does not interrupt entering
- **WHEN** a visitor follows Tutorial Paso 1 to install and enter
- **THEN** the bonito reference appears as a single optional aside link (e.g. `¿Quieres que se vea bonito?`) and the install-choose-play steps complete without visiting `/bonito`

#### Scenario: Media budget preserved
- **WHEN** the teaser and page are added
- **THEN** no new committed video or image pushes demo media over the 6 MB budget, and the instance `.zip` stays out of the repo

### Requirement: Uso restringido de "amigos" en el copy público
The system SHALL usar las palabras `amigo(s)` / `entre amigos` / `para amigos` solo en contextos de privacidad, acceso o confianza donde aportan significado, y SHALL NOT usarlas como adorno general en hero, navegación, descripciones o divisores.

#### Scenario: Visitante abre la portada
- **WHEN** un visitante abre `/` en desktop
- **THEN** el header, hero, tutorial y divisores no contienen "amigos" salvo en el aviso de privacidad "No la compartas fuera del grupo" y referencias funcionales a whitelist/invitación

#### Scenario: Visitante abre una página legal o de ayuda
- **WHEN** un visitante abre `/terms-of-service`, `/privacy-policy` o `/support`
- **THEN** "amigos/grupo" aparece como máximo una vez por página y solo para explicar carácter privado, whitelist o no-compartir direcciones

#### Scenario: Búsqueda de sobreuso
- **WHEN** se busca `amig` (insensible a mayúsculas) en `www/src/pages` y `www/src/components`
- **THEN** el total de coincidencias en copy visible es <= 8 y ninguna está en `title`/`description` meta salvo `/terms-of-service` si se conserva por SEO privado

### Requirement: Redacción neutra por defecto
The system SHALL sustituir cada mención eliminada de "amigos" por una formulación neutra equivalente sin cambiar navegación, estructura ni funcionalidad.

#### Scenario: Sustituciones aplicadas
- **WHEN** un visitante lee cualquier página reescrita
- **THEN** ve "servidor privado", "mundo privado", "con whitelist", "fuera del grupo", "otros jugadores" o "personas que autorices" donde antes decía "amigos", con el mismo significado de acceso

#### Scenario: Comandos que contienen "friends" se preservan
- **WHEN** un visitante lee `/plugins` o el teaser en `/`
- **THEN** el comando literal `/bp friends` sigue documentado tal cual, pero el texto alrededor no repite "amigos" (usa "personas que autorices / por nombre")

#### Scenario: Tono y SEO preservados
- **WHEN** un visitante abre cualquier página reescrita
- **THEN** el tono Tijuana-casual ("banda", "arre", "ponte trucha") y los `title`/`description` siguen siendo claros y en español, sin rutas ni jerarquía de headings alteradas

### Requirement: Landing anónimo servido desde edge-cache

El sistema SHALL servir `GET /` sin query con `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` (ya implementado en `src/middleware.ts`) Y con una Cache Rule en Cloudflare que haga elegible ese HTML para caché de edge, de modo que el visitante frío tras silencio reciba el snapshot sin esperar el SSR de origen.

#### Scenario: Visitante frío recibe snapshot del edge

- **WHEN** un visitante anónimo abre `https://mc.chrislabs.net/` tras >5 min sin tráfico
- **THEN** el TTFB es < 1s y la respuesta trae `cf-cache-status: HIT` o `STALE`, con el contenido del snapshot anónimo vigente.

#### Scenario: Query de error nunca se cachea

- **WHEN** un visitante abre `/?error=nombre#whitelist` (refleja nick/contacto del intento)
- **THEN** la respuesta trae `Cache-Control: private, no-store` y `cf-cache-status: DYNAMIC`, sin filtrar datos de un visitante a otro.

### Requirement: SSR del landing no bloqueado por el sondeo de presencia

El sistema SHALL mantener el TTFB de origen de `GET /` por debajo de 1s en p50 **y p99** aun con el escritor de presencia activo (`PRESENCIA_WRITER=1`): el tick de sondeo/rollup/aprendizaje no SHALL bloquear el render del request en el event loop de Node más de una fracción del intervalo de sondeo.

#### Scenario: Tick de presencia concurrente con visita

- **WHEN** el poller sondea mundos inalcanzables (timeouts) mientras un visitante abre `/`
- **THEN** el origen responde `/` en < 1s (p50) y la página sigue 200 con el shell de tráfico neutro (hidratación por la isla).

#### Scenario: Rollup horario concurrente con visita

- **WHEN** el rollup horario recomputa mientras un visitante abre `/`
- **THEN** el origen responde `/` en < 1s (p99) sin esperar al rollup.

### Requirement: Estado de servidores en isla persistente con sondeo por loopback

El sistema SHALL pintar el estado vivo de cada mundo en una isla (`client:visible`)
que conserva lo ya cargado: una vez que un badge/curva muestra datos, los refrescos
de fondo (`/api/presencia`) actualizan en sitio sin revertir a "Cargando estado…"
ni parpadear a "Sin respuesta" por un solo tick fallido. Y el objetivo del sondeo
SHALL ser configurable por entorno (`PRESENCIA_SONDEO`: mapa `backend → host`;
vacío = `host` de `SERVERS_JSON` como hoy): en labserv001 apunta a las URLs
playit jaladas desde localhost, pero el código no SHALL asumir localhost nunca.
El resultado se persiste en SQLite (mismo esquema de hoy: `presencia_samples` y
rollups); la isla lee de ese persistido.

#### Scenario: Estado persistente tras cargar

- **WHEN** la isla ya pintó "En línea · 3/20" y llega un refresco de fondo sin datos o con un hueco aislado
- **THEN** el badge conserva "En línea · 3/20" (o su última medición con edad) en vez de volver a "Cargando…" o a "Sin respuesta".

#### Scenario: Sondeo vía playit configurable, con persistido en SQLite

- **WHEN** el worker de fondo sondea un mundo
- **THEN** resuelve el objetivo desde `PRESENCIA_SONDEO` (mapa `backend → host`) con fallback al `host` de `SERVERS_JSON`, hace curl a esa URL y escribe el resultado en SQLite (`presencia_samples`, mismo esquema que hoy); la isla lee de ese persistido, así lo ya cargado permanece aunque un tick falle.

#### Scenario: Sin dependencia de localhost quemada

- **WHEN** `PRESENCIA_SONDEO` está vacío o el deploy corre en otro host
- **THEN** el sondeo usa los `host` de `SERVERS_JSON` exactamente como hoy, sin asumir loopback ni playit.

#### Scenario: Sondeo con timeout acotado

- **WHEN** un mundo Bedrock no responde RakNet ni TCP
- **THEN** el sondeo de esa unidad resuelve en ≤ 3s y registra hueco (`online = NULL`, baja cobertura), nunca un falso cero.

### Requirement: Dynamic zones hydrate on demand
The system SHALL defer presence and donation data below the fold until the zone is about to be seen or the browser is idle, instead of computing it during server render.

#### Scenario: Traffic widget loads when scrolled into view
- **WHEN** a visitor scrolls the traffic widget into view
- **THEN** the system fetches its data and replaces the skeleton with numbers and curve

#### Scenario: Donation bar loads when the browser is idle
- **WHEN** the landing finishes first paint and the browser goes idle
- **THEN** the system fetches the donation summary and replaces the bar skeleton

### Requirement: Landing HTML is edge-cacheable
The system SHALL serve the landing with a public cache header allowing the edge to keep a snapshot for 60 seconds and serve stale snapshots for up to 5 minutes while revalidating in the background.

#### Scenario: First visitor after idle gets a snapshot
- **WHEN** a visitor opens the landing after a period without traffic
- **THEN** the edge serves the cached snapshot immediately without waiting for origin render

#### Scenario: Snapshot revalidates in background
- **WHEN** a snapshot is served stale
- **THEN** the edge refreshes it from origin without blocking the visitor

### Requirement: Lightweight health endpoint
The system SHALL expose `GET /salud` returning 200 with a minimal body and no page render nor heavy database work, suitable for container healthchecks and uptime monitors.

#### Scenario: Healthcheck does not render the landing
- **WHEN** the container orchestrator probes `GET /salud`
- **THEN** the system answers 200 without rendering any page or running presence rollups

### Requirement: Server list grouped by world
The system SHALL render each configured world and its transport addresses in one flat list, grouped by world with a heading and separation by proximity and common region instead of tabs, so every configured address is visible without interaction. The copy button stays progressive enhancement over manual text selection, and the reference empty-state tone applies when no servers are configured.

#### Scenario: All addresses visible without interaction
- **WHEN** two worlds are configured, each with a Java and a Bedrock address
- **THEN** the page shows four address rows under two world headings, with nothing hidden behind a control

#### Scenario: Copy button copies the address
- **WHEN** a visitor activates Copiar on an address
- **THEN** the system copies the address to the clipboard and confirms visually

#### Scenario: World headings keep the hierarchy
- **WHEN** an assistive technology parses the servers section
- **THEN** each world is announced as a heading one level below the section heading, in configured order

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows the Spanish empty-state message in place of the list

#### Scenario: Narrow viewport
- **WHEN** the section is viewed at 390px width
- **THEN** the longest address wraps or shrinks inside its row and the page shows no horizontal overflow

### Requirement: Status badge per transport address
The system SHALL show one live status badge per address row rather than one per world, because two transports of the same world can differ (Bedrock over NetherNet may answer without player counts), and SHALL show no status badge for an entry that has no address to test ("IP por mensaje privado").

#### Scenario: Java answers with counts and Bedrock answers without
- **WHEN** a world's Java address reports 3/20 and its Bedrock address answers without counts
- **THEN** the Java row shows "En línea · 3/20" and the Bedrock row shows "En línea" with no counts

#### Scenario: Private-IP entry has no badge
- **WHEN** a configured entry has no host and displays "IP por mensaje privado"
- **THEN** that row shows no status badge at all, and no "Sin respuesta" claim about a server that was never probed

#### Scenario: Transport rows of one world stay together
- **WHEN** a visitor reads a world group with two transports
- **THEN** the two rows appear adjacent under that world's heading, never separated by rows of another world

### Requirement: Activity summary once per world
The system SHALL present the world's activity level and typical-band summary once, in the world heading area, and SHALL NOT repeat it per transport address row.

#### Scenario: Two transports, one activity line
- **WHEN** a world group is rendered with a Java row and a Bedrock row
- **THEN** the level and the "suele estar…" line appear once for the world, and neither address row repeats them

#### Scenario: No activity data for the world
- **WHEN** a world has no measured activity yet
- **THEN** the heading area shows the quiet no-data state once and the address rows still render normally

### Requirement: Heading counts worlds not addresses
The system SHALL count worlds, i.e. distinct grouped backends, when it states how many worlds the group has.

#### Scenario: Two worlds with two transports each
- **WHEN** four configured address entries collapse into two backends
- **THEN** the section heading says two worlds, not four

#### Scenario: A world with a single transport
- **WHEN** a configured world declares only a Java address
- **THEN** it counts as one world and shows one address row

### Requirement: Connection details live in one section
The system SHALL render each configured address exactly once per page, inside the worlds section that also carries the activity graphs. The separate quick-entry section SHALL NOT exist as a second list: its unique content (the announced version and the `/register` reminder) moves into the worlds section, and the `entrada-rapida` anchor SHALL keep resolving so a link already shared outside the site still lands somewhere.

#### Scenario: One address list on the page
- **WHEN** two worlds with two transports each are configured
- **THEN** the four addresses appear once, in the worlds section, and nowhere else on the page

#### Scenario: Quick-entry content survives the merge
- **WHEN** a returning friend opens the landing looking for the fast path
- **THEN** the worlds section shows, together, the announced version, each world's addresses and the `/register` reminder, without needing to read the guide

#### Scenario: Old anchor still resolves
- **WHEN** a visitor arrives through a link to `#entrada-rapida`
- **THEN** the browser lands on the merged connection block and no dead fragment is left behind

#### Scenario: A section is not replaced by an empty shell
- **WHEN** the quick-entry section is removed
- **THEN** no orphan heading, empty container, duplicate copy-button handler, or nav link pointing at it remains in the page

### Requirement: Server cards refresh while open
The system SHALL update the live badge in place while a visitor keeps the page open, without a reload, and SHALL show how old the displayed measurement is. The badge SHALL keep working as a static snapshot when the visitor has JavaScript disabled.

#### Scenario: Player joins while the page is open
- **WHEN** a visitor keeps the page open and a player joins a world
- **THEN** the badge changes to the new count on its own within the refresh interval

#### Scenario: Hidden tab
- **WHEN** the page is not visible to the visitor
- **THEN** the system stops refreshing until the page becomes visible again

#### Scenario: No JavaScript
- **WHEN** a visitor has JavaScript disabled
- **THEN** the card still shows the snapshot rendered on the server

#### Scenario: Silent to assistive technology
- **WHEN** the badge value changes while a screen reader is reading the page
- **THEN** the change is not announced as a new message

### Requirement: Reusable traffic component
The system SHALL provide the activity view as one reusable component that any page can mount for any world group, showing the current level and the typical band for the same weekday and hour, and the component SHALL keep its behavior and states identical wherever it is mounted.

#### Scenario: Mounted outside the server section
- **WHEN** a page mounts the component for a world group without the server cards
- **THEN** the component renders the same levels, band, and states as it does on the home page

#### Scenario: Mounted more than once on one page
- **WHEN** a page mounts the component for two world groups
- **THEN** each mount refreshes and renders its own data without interfering with the other

#### Scenario: No baseline configured
- **WHEN** the component is mounted for a group with no declared or observed baseline
- **THEN** it renders the current level without a band instead of failing

### Requirement: Traffic component states
The system SHALL render the traffic component in exactly one of its defined states — current, quiet, no data, unreachable, stale, or unconfigured — and SHALL describe each non-measurement state as missing information rather than as an empty world, in Spanish and with a next step.

#### Scenario: Measured quiet hour
- **WHEN** the group has good coverage and its current occupancy is zero
- **THEN** the component says the worlds are quiet now, as a measurement, not as missing data

#### Scenario: Not measured
- **WHEN** the coverage for the hours being shown is below the configured threshold
- **THEN** the component says it has no data for those hours and does not draw the curve down to zero

#### Scenario: Cannot be reached
- **WHEN** the newest measurement for the group is an unreachable probe
- **THEN** the component shows the same "Sin respuesta" wording used on the server cards

#### Scenario: Nothing configured
- **WHEN** no world with an address is configured
- **THEN** the component is not rendered at all and the surrounding page is unchanged

#### Scenario: Stale measurement
- **WHEN** the newest measurement is older than the freshness limit
- **THEN** the component shows the value with its age and says it may be behind

### Requirement: Presence never names a player
The system SHALL present activity as counts and levels only: no player name, no player head or skin image, and no request to a third-party avatar or skin service from any page.

#### Scenario: Activity rendered for a busy world
- **WHEN** four players are inside a world
- **THEN** the page shows the level and count only, with no identity of any player

#### Scenario: Head or skin image considered
- **WHEN** a page needs an avatar for a player
- **THEN** the system shows a neutral placeholder rather than fetching an identity-bearing image
