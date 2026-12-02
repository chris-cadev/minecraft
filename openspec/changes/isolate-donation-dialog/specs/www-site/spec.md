# Spec Delta

## MODIFIED Requirements

### Requirement: Visual parity with the reference design
The system SHALL reproduce the reference visual system (color tokens, Silkscreen display + Inter body type, spacing rhythm, radii, card and button styles) and the full Spanish copy from `index.html` across all public sections. The donation section is an approved deviation: it shows meta bar, donor list, and a single donate button, with the form isolated in a modal dialog (no-JS fallback page keeps the same styles).

#### Scenario: Public page matches reference
- **WHEN** a visitor opens the home page at desktop width
- **THEN** the system shows the reference header, hero, server cards, Discord, tutorial, rules, FAQ, and whitelist sections with matching layout and copy

#### Scenario: Responsive behavior preserved
- **WHEN** a visitor opens the site at 390px width
- **THEN** the system shows the same content stacked without horizontal overflow, matching the reference responsive behavior

#### Scenario: Donation section shows button not inline form
- **WHEN** a visitor reads `#donar` without opening the dialog
- **THEN** the system shows the meta bar, donor list, and donate button with amount and month, without visible nick inputs

### Requirement: Section and navigation parity
The system SHALL expose every reference section (empezar, servidores, discord, tutorial pasos, normas, preguntas, whitelist, donar) with working in-page navigation and preserved heading hierarchy and skip-link. The donar dialog SHALL trap focus, return focus on close, and fall back to `/donar` without JavaScript.

#### Scenario: Anchor navigation works
- **WHEN** a visitor clicks the Servidores nav link
- **THEN** the system scrolls to the servers section without a full page reload failure

#### Scenario: Heading hierarchy preserved
- **WHEN** an assistive technology parses any public page
- **THEN** the system presents one top-level heading followed by hierarchical section headings matching the reference order

#### Scenario: Donation dialog navigation
- **WHEN** a visitor opens and closes the donation dialog
- **THEN** the system moves focus into the dialog on open and returns it to the activating button on close without changing the page URL
