# www-directo Specification

## Purpose

La página y la sección del directo muestran el Twitch del canal con un embed funcional en cualquier entorno, y un estado offline claro cuando no hay canal configurado.

## Requirements

### Requirement: Embed parent equals the configured public host

The system SHALL render the Twitch embed with the `parent` taken from the configured public hostname when it is defined, so the player and the chat load behind any proxy or tunnel.

#### Scenario: Prod embed carries the public host

- **WHEN** the public host is configured and a visitor opens `/directo`
- **THEN** the embed container carries that host as its parent and both iframes request Twitch with the same parent.

#### Scenario: Player and chat agree on the parent

- **WHEN** the embed is rendered with a configured host
- **THEN** the player iframe and the chat iframe use the identical parent value and the browser reports no frame-ancestors violation.

### Requirement: Fallback to the request host when unconfigured

The system SHALL fall back to the request host for the embed parent when no public host is configured or it is invalid, preserving current local behavior.

#### Scenario: Local dev without the variable

- **WHEN** no public host is configured and a visitor opens `/directo` locally
- **THEN** the embed parent equals the local request host exactly as today.

#### Scenario: Invalid value degrades to the fallback

- **WHEN** the configured value is empty or not a valid hostname
- **THEN** the embed parent equals the request host and the page still returns 200.

### Requirement: Offline state without a channel

The system SHALL show the offline state instead of the embed when no Twitch channel is configured, without Twitch iframes or mentions beyond the follow link.

#### Scenario: No channel configured

- **WHEN** a visitor opens `/directo` with no channel configured
- **THEN** the page returns 200 with the offline card and no embed container.
