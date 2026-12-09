# www-obs-overlay Specification

## Purpose

OBS muestra el chat curado con la estética del sitio mediante un endpoint con token, pensado como browser source sin exponer el panel admin.

## Requirements

### Requirement: Token-gated overlay endpoint
The system SHALL serve an OBS overlay page rendering the curated chat only when the request carries the configured overlay token, and SHALL reveal nothing otherwise.

#### Scenario: Valid token
- **WHEN** OBS (or a browser) loads the overlay URL with the correct `OVERLAY_TOKEN`
- **THEN** the system returns 200 with the styled chat feed of approved and featured messages.

#### Scenario: Missing or wrong token
- **WHEN** the overlay URL is requested without the token or with a wrong one
- **THEN** the system responds 404 with no chat content and no hint that the endpoint exists.

#### Scenario: No token configured
- **WHEN** `OVERLAY_TOKEN` is empty or unset
- **THEN** every overlay request responds 404 (fail closed).

### Requirement: Overlay styling and OBS behavior
The system SHALL style the overlay with the site's visual system on a transparent-friendly layout and update without manual refresh, sized for a typical OBS browser-source dock.

#### Scenario: Visual review
- **WHEN** a reviewer opens the overlay URL with a valid token
- **THEN** messages use the site's tokens and type, the background stays transparent, and new curated messages appear within seconds without reload.

#### Scenario: Empty overlay
- **WHEN** no message has been approved yet
- **THEN** the overlay renders empty (transparent) rather than placeholder text that would burn into the stream.
