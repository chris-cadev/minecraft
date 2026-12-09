# www-branding Specification

## Purpose

Give the site a recognizable Minecraft identity in the browser tab and header by using the provided grass-block pixel-art as the single canonical logo and favicon source.

## Requirements

### Requirement: Browser tab icon shows the grass-block logo

The system SHALL serve the grass-block logo as the favicon for every public page via the shared base layout, so the browser tab shows the logo instead of the default blank icon.

#### Scenario: Tab icon present on home page

- **WHEN** a visitor opens any page rendered with the shared base layout
- **THEN** the document head contains a PNG favicon link pointing at the committed logo asset under `/`

#### Scenario: Apple touch icon available

- **WHEN** a visitor adds the site to an iOS home screen
- **THEN** the system serves a 180×180 Apple touch icon derived from the same grass-block source

#### Scenario: No-JS and cached loads keep the icon

- **WHEN** a visitor loads the page with JavaScript disabled or from cache
- **THEN** the favicon still renders because it is a plain `<link>` in static HTML, not injected by script

### Requirement: Public header brand mark uses the logo image

The system SHALL render the grass-block logo image as the header brand mark next to "Nuestra guía Minecraft", replacing the CSS-only `.marca-bloque` block, at 32×32 px with crisp pixel-art rendering.

#### Scenario: Header shows logo image

- **WHEN** a visitor opens the home page at desktop width
- **THEN** the header brand link shows the logo `<img>` at 32 px beside the existing title text, with no layout shift versus the old block

#### Scenario: Logo is accessible

- **WHEN** an assistive technology parses the header
- **THEN** the logo image is marked decorative (`alt=""` + `aria-hidden`) because the adjacent brand link already carries the accessible name "Guía privada inicio"

#### Scenario: Logo degrades gracefully

- **WHEN** the logo image file fails to load
- **THEN** the header still shows the brand text and navigation with intact layout, and the page returns 200

### Requirement: Admin headers reuse the same logo mark

The system SHALL use the same grass-block logo image for the brand mark in the admin headers, keeping public and admin identity consistent.

#### Scenario: Admin pages show the logo

- **WHEN** a moderator opens an admin page
- **THEN** the admin header shows the same 32 px logo image with the same decorative marking as the public header

### Requirement: Logo assets are local and lightweight

The system SHALL commit the logo source plus generated icon variants under `www/public/` and reference them with root-relative URLs, keeping the total added payload under 150 KB.

#### Scenario: Assets served locally

- **WHEN** the site is deployed without external network access
- **THEN** the favicon, touch icon, and header logo all load from same-origin `/`-rooted paths with long-lived immutable caching

#### Scenario: Pixel-art stays crisp

- **WHEN** the 32 px header logo renders on standard and high-DPI screens
- **THEN** the image uses `image-rendering: pixelated` so edges stay sharp instead of blurred by smoothing
