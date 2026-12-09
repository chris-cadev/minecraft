# www-discord-redirect Specification

## Purpose

Memorable public shortcut that sends any visitor of the www site to the current Discord invite without exposing or hardcoding the invite URL in pages.

## Requirements

### Requirement: Discord shortcut redirects to the configured invite

The system SHALL answer `GET /discord` with a redirect to the invite URL from `DISCORD_INVITE_URL`.

#### Scenario: Visitor opens the shortcut

- **WHEN** a visitor requests `GET /discord`
- **THEN** the system responds with status 302 and a `Location` header equal to the trimmed `DISCORD_INVITE_URL` value

#### Scenario: Invite URL has surrounding whitespace

- **WHEN** `DISCORD_INVITE_URL` contains leading or trailing whitespace
- **THEN** the system trims it before redirecting and never emits a `Location` with whitespace

#### Scenario: Shortcut works without JavaScript

- **WHEN** a visitor without JavaScript requests `GET /discord`
- **THEN** the system still redirects via HTTP status, with no page body or script required

### Requirement: Missing invite fails loudly in Spanish

The system SHALL NOT redirect to an empty, relative, or hard-coded fallback URL when `DISCORD_INVITE_URL` is missing or blank.

#### Scenario: Variable not configured

- **WHEN** a visitor requests `GET /discord` and `DISCORD_INVITE_URL` is unset or blank
- **THEN** the system responds with status 503 and a Spanish message explaining Discord is not available, plus a link back to `/`

#### Scenario: No silent fallback link

- **WHEN** `DISCORD_INVITE_URL` is unset or blank
- **THEN** the system never redirects to `discord.gg` or any other invite on its own
