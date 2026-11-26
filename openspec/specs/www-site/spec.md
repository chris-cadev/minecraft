# www-site Specification

## Purpose

Production Astro website that looks and reads exactly like the approved static reference design, so players get the same Spanish guide experience with real dynamic data behind it.

## Requirements

### Requirement: Visual parity with the reference design
The system SHALL reproduce the reference visual system (color tokens, Silkscreen display + Inter body type, spacing rhythm, radii, card and button styles) and the full Spanish copy from `index.html` across all public sections.

#### Scenario: Public page matches reference
- **WHEN** a visitor opens the home page at desktop width
- **THEN** the system shows the reference header, hero, server cards, Discord, tutorial, rules, FAQ, and whitelist sections with matching layout and copy

#### Scenario: Responsive behavior preserved
- **WHEN** a visitor opens the site at 390px width
- **THEN** the system shows the same content stacked without horizontal overflow, matching the reference responsive behavior

### Requirement: Section and navigation parity
The system SHALL expose every reference section (empezar, servidores, discord, tutorial pasos, normas, preguntas, whitelist) with working in-page navigation and preserved heading hierarchy and skip-link.

#### Scenario: Anchor navigation works
- **WHEN** a visitor clicks the Servidores nav link
- **THEN** the system scrolls to the servers section without a full page reload failure

#### Scenario: Heading hierarchy preserved
- **WHEN** an assistive technology parses any public page
- **THEN** the system presents one top-level heading followed by hierarchical section headings matching the reference order

### Requirement: Server list with reference card design
The system SHALL render each configured server group as a compact tab (one tab per backend: Java + Bedrock rows with copyable address chip, copy button, and live badge), grouped from runtime configuration, with the reference empty-state tone when no servers are configured. Tabs switch without JavaScript (radio inputs); the copy button is progressive enhancement over manual text selection.

#### Scenario: Configured servers render as tabs
- **WHEN** two backends are configured at runtime
- **THEN** the system shows two tabs, each with its Java and Bedrock copyable addresses

#### Scenario: Copy button copies the address
- **WHEN** a visitor activates Copiar on an address
- **THEN** the system copies the address to the clipboard and confirms visually

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows a Spanish empty-state message in place of the tabs

### Requirement: Live server status on cards
The system SHALL ping each configured server at request time (Java SLP over TCP, Bedrock RakNet over UDP, 2.5s timeout, 30s cache) and show a live badge on its card: green "En línea · N/M" with player counts when reachable, plain "Sin respuesta" when not. A ping failure SHALL never break the page.

#### Scenario: Reachable server shows players
- **WHEN** a configured server answers the ping with 3/20 players
- **THEN** the system shows "En línea · 3/20" on its card

#### Scenario: Unreachable server degrades gracefully
- **WHEN** a configured server does not answer within the timeout
- **THEN** the system shows "Sin respuesta" on its card and the page still returns 200

#### Scenario: Bedrock NetherNet reachable without player counts
- **WHEN** a Bedrock server ignores the RakNet ping (NetherNet transport) but accepts TCP on its port
- **THEN** the system shows "En línea" without player counts instead of "Sin respuesta"

#### Scenario: Bedrock shares its backend Java count
- **WHEN** a Bedrock card has no counts of its own and a Java server is online with counts
- **THEN** the system shows the Java counts on the Bedrock card too (same backend)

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
The system SHALL render the step-0 demo of "¿Qué es esto que vamos a hacer?" as a silent WebM video inside the tutorial's placeholder figure, with a poster image, native playback controls, and a Spanish caption describing the actual footage. It SHALL NOT autoplay and SHALL NOT carry an audio track.

#### Scenario: Placeholder replaced by the demo
- **WHEN** a visitor opens the home page at desktop width
- **THEN** step 0 shows the demo video with its poster and a Spanish caption in place of the empty placeholder box, with no audio track and no automatic playback

#### Scenario: Visitor starts playback
- **WHEN** a visitor activates the video's play control
- **THEN** the video plays silently in place, without navigating away or opening a dialog

#### Scenario: Poster-first loading
- **WHEN** a visitor loads the page but never plays the demo
- **THEN** the browser downloads no video bytes beyond metadata, only the poster image

#### Scenario: Media failure degrades gracefully
- **WHEN** the video file fails to load or the browser cannot decode WebM/VP9
- **THEN** the figure still shows its poster and caption and the rest of the page renders unaffected

### Requirement: Gameplay cut in the beginner FAQ
The system SHALL show a short silent gameplay cut inside the FAQ entry "Nunca jugué, ¿me voy a perder?", presented alongside the existing YouTube dialog button without altering that dialog's behavior.

#### Scenario: Clip available in the FAQ entry
- **WHEN** a visitor expands the "Nunca jugué, ¿me voy a perder?" entry
- **THEN** the gameplay cut is shown with its poster next to the existing YouTube button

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
