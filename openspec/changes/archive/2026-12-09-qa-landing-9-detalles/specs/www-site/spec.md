# Spec Delta

## MODIFIED Requirements

### Requirement: Visual parity with the reference design
The system SHALL reproduce the reference visual system (color tokens, Silkscreen display + Inter body type, spacing rhythm, radii, card and button styles) and the Spanish copy across all public sections, with the documented QA deviations: the brand reads "Otro Server de Minecraft" (not "Nuestra guía Minecraft"), the tutorial stays on the official-launcher happy path, keyboard keys render as keys and commands as code, and no copy mentions the visitor's ability to pay.

#### Scenario: Public page matches reference
- **WHEN** a visitor opens the home page at desktop width
- **THEN** the system shows the reference header, hero, server cards, Discord, tutorial, rules, FAQ, and whitelist sections with matching layout and copy

#### Scenario: Responsive behavior preserved
- **WHEN** a visitor opens the site at 390px width
- **THEN** the system shows the same content stacked without horizontal overflow, matching the reference responsive behavior

#### Scenario: Brand reads as Otro Server de Minecraft
- **WHEN** a visitor reads the header brand, page titles, or footer
- **THEN** the system shows "Otro Server de Minecraft" and no "Nuestra guía Minecraft" remnant stays visible

### Requirement: Section and navigation parity
The system SHALL expose every reference section (empezar, servidores, discord, tutorial pasos, normas, preguntas, whitelist) with working in-page navigation and preserved heading hierarchy and skip-link. The free-launcher block no longer lives on the landing: it lives on `/ayuda` with preserved anchors, and the landing links out to `/ayuda#launchers-gratis`, `/ayuda#java`, and `/ayuda#errores`.

#### Scenario: Anchor navigation works
- **WHEN** a visitor clicks the Servidores nav link
- **THEN** the system scrolls to the servers section without a full page reload failure

#### Scenario: Heading hierarchy preserved
- **WHEN** an assistive technology parses any public page
- **THEN** the system presents one top-level heading followed by hierarchical section headings matching the reference order

#### Scenario: Launcher links resolve on the help page
- **WHEN** a visitor activates the free-launcher link from tutorial step 1
- **THEN** the system navigates to `/ayuda#launchers-gratis`

## ADDED Requirements

### Requirement: Official-only tutorial happy path
The system SHALL keep landing tutorial step 1 on the official launcher only, with no free-launcher or Java-install steps inline.

#### Scenario: Step 1 shows the official flow
- **WHEN** a visitor reads tutorial step 1 on the landing
- **THEN** the system shows only the official download, version, and single test-play steps plus small links to the help anchors

### Requirement: Lean step 2 without duplicate call to action
The system SHALL render tutorial step 2 as summary plus the embedded request form, with no intro paragraph duplicating the whitelist section and no "Ir a pedir acceso" button.

#### Scenario: Step 2 has a single path forward
- **WHEN** a visitor reads tutorial step 2
- **THEN** the system shows the embedded form and no second button pointing at the same form below

### Requirement: Linear step 3 ending in an error link
The system SHALL render tutorial step 3 as 3A-3C only, ending in a small link to `/ayuda#errores`, with no inline error-resolution block.

#### Scenario: Step 3 ends at the door
- **WHEN** a visitor finishes step 3C
- **THEN** the system offers the error link and no 3D troubleshooting block follows inline

### Requirement: Full-width stacked multiplayer and password steps
The system SHALL stack tutorial steps 3 and 4 in a single full-width column so each screenshot renders at maximum width keeping its aspect ratio.

#### Scenario: Screenshots use the full column
- **WHEN** a visitor opens steps 3 or 4 at desktop width
- **THEN** each capture fills the content column at its native aspect ratio instead of half-column compression

### Requirement: Key and code semantics in instructions
The system SHALL render physical keys (such as T) as keyboard keys and chat commands (such as /register) as code wherever in-game steps are described.

#### Scenario: Chat key is distinguishable from a command
- **WHEN** a visitor reads the "open the chat" instruction
- **THEN** the system shows T as a key and /register as code with visually distinct styles

### Requirement: Pay-neutral launcher wording
The system SHALL word the free-launcher section without referencing money or the ability to pay, using acquisition wording instead.

#### Scenario: No money wording on launchers
- **WHEN** a visitor reads the launcher section kicker and heading
- **THEN** the system shows the "Conseguir el juego" family with no "sin dinero" or "no puedes comprarlo" wording

### Requirement: Server-plugins teaser wording and single-line trade
The system SHALL label the plugins teaser as server plugins and keep the /trade item on a single line at desktop width.

#### Scenario: Teaser reads as server plugins
- **WHEN** a visitor reads the plugins teaser kicker
- **THEN** the system shows the "Plugins del servidor" family instead of "Extras entre amigos"

#### Scenario: Trade item does not wrap mid-command
- **WHEN** a visitor reads the trade item at desktop width
- **THEN** the system keeps the /trade command together on one line
