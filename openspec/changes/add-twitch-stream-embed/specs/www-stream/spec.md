# Spec Delta

## Purpose

El sitio público ofrece el directo de Twitch embebido con la misma experiencia visual en español: una entrada en el landing y una página dedicada con player y chat, configuradas por entorno y con estado fuera de línea cuando no hay transmisión.

## ADDED Requirements

### Requirement: Stream section on the landing page
The system SHALL render a live-stream entry section on the landing page with a button linking to the stream page, using the site's existing visual system.

#### Scenario: Channel configured
- **WHEN** `TWITCH_CHANNEL` is set and a visitor loads `/`
- **THEN** the landing shows the stream section with a button linking to `/directo`.

#### Scenario: Channel not configured
- **WHEN** `TWITCH_CHANNEL` is empty or unset and a visitor loads `/`
- **THEN** the landing shows no stream section and the page still returns 200.

### Requirement: Dedicated stream page with player and chat
The system SHALL serve a `/directo` page embedding the Twitch player and the Twitch chat for the configured channel.

#### Scenario: Visit stream page
- **WHEN** a visitor with JavaScript enabled loads `/directo` and the channel is configured
- **THEN** the page renders the Twitch player embed and the Twitch chat embed side by side (stacked on narrow viewports).

#### Scenario: No JavaScript fallback
- **WHEN** a visitor loads `/directo` without JavaScript
- **THEN** the page shows a plain link to `https://www.twitch.tv/<canal>` instead of the embeds and still returns 200.

#### Scenario: Channel not configured
- **WHEN** `TWITCH_CHANNEL` is empty or unset and a visitor loads `/directo`
- **THEN** the page returns 200 with an offline-state message in Spanish and no Twitch embeds.

### Requirement: Offline state without hardcoded dates
The system SHALL present the stream as a generic live/offline state and SHALL NOT hardcode episode dates in the page content.

#### Scenario: Offline visit
- **WHEN** a visitor loads the stream section or page while there is no transmission (or the channel is unknown)
- **THEN** the system shows an offline message in Spanish with no dates and a link to follow the channel.

### Requirement: Visual parity with the landing design
The system SHALL style the stream section, button, and `/directo` page with the reference visual system (color tokens, Silkscreen display + Inter body type, card and button styles) already used by the landing page.

#### Scenario: Visual review
- **WHEN** a reviewer opens `/` and `/directo`
- **THEN** the stream section and stream page use the same tokens, type scale, and button styles as the rest of the landing.
