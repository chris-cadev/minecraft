# Spec Delta

## Purpose

The `/directo` page presents the Twitch stream as a theater-first watch surface in Spanish, with the player dominant, chat matched in height, and clear fallbacks when offline or embeds are unavailable.

## ADDED Requirements

### Requirement: Compact live header bar on directo page
The system SHALL render `/directo` with a compact live bar (kicker, title, single Abrir en Twitch escape plus Volver link) instead of the full guide portada block.

#### Scenario: Channel configured shows compact bar
- **WHEN** a visitor loads `/directo` with `TWITCH_CHANNEL` set
- **THEN** the page shows the compact live bar above the stage with one primary heading and both links reachable by keyboard

#### Scenario: Heading hierarchy preserved
- **WHEN** assistive technology parses `/directo`
- **THEN** the system presents one H1 followed by hierarchical section headings and the existing skip-link

### Requirement: Theater stage with dominant player
The system SHALL render the stream stage full-width (wide max approx 1600px, edge-to-edge on large screens) with the player visually dominant over chat at desktop widths.

#### Scenario: Desktop theater proportions
- **WHEN** a visitor loads `/directo` with JavaScript at desktop width and channel configured
- **THEN** the player occupies roughly twice the chat width and appears above the fold without scrolling past a portada

#### Scenario: Narrow viewport stacks
- **WHEN** a visitor loads `/directo` at 390px width
- **THEN** the player stacks above chat with no horizontal overflow and chat appears below the player

### Requirement: Chat height matched to player
The system SHALL size the Twitch chat embed to match the player height on desktop and to a usable fixed height when stacked.

#### Scenario: Desktop heights match
- **WHEN** a visitor loads `/directo` at desktop width
- **THEN** the chat frame bottom aligns with the player frame bottom within layout tolerance and neither collapses to zero height

#### Scenario: Stacked chat stays usable
- **WHEN** a visitor loads `/directo` on a narrow viewport
- **THEN** the chat frame renders at a minimum usable height and remains operable by touch and keyboard

### Requirement: Fallbacks preserved in theater layout
The system SHALL preserve offline, no-JS, and blocked-embed fallbacks inside the theater layout without breaking the page.

#### Scenario: Channel not configured
- **WHEN** `TWITCH_CHANNEL` is empty and a visitor loads `/directo`
- **THEN** the page returns 200 with a Spanish offline message, a link back to the guide, and no Twitch iframes

#### Scenario: No JavaScript
- **WHEN** a visitor loads `/directo` without JavaScript and channel configured
- **THEN** the page shows a plain link to the Twitch channel instead of embeds and still returns 200

#### Scenario: Embed blocked
- **WHEN** the browser blocks Twitch iframes and channel configured
- **THEN** the stage still shows a visible link to open or follow the channel in Twitch

### Requirement: Theater keeps site visual system
The system SHALL style the live bar, stage, and fallbacks with the existing reference tokens (colors, Silkscreen display + Inter body, radii, card and button styles).

#### Scenario: Visual review
- **WHEN** a reviewer opens `/directo` at desktop and mobile widths
- **THEN** the bar, player frame, chat frame, and buttons use the same tokens and type scale as the rest of the site
