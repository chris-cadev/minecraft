# Spec Delta

## Purpose

Production Astro website that looks and reads exactly like the approved static reference design, so players get the same Spanish guide experience with real dynamic data behind it.

## ADDED Requirements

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
The system SHALL render each configured server as a reference-style card (name, badges, address block, description, footer) driven by runtime configuration, with the reference empty-state tone when no servers are configured.

#### Scenario: Configured servers render as cards
- **WHEN** two servers are configured at runtime
- **THEN** the system shows two cards in the reference card style with each server's name and address

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows a Spanish empty-state message in place of the card grid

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
