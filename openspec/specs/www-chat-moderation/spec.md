# www-chat-moderation Specification

## Purpose

Los moderadores curan el chat del directo desde el panel admin: los mensajes de Twitch se guardan y solo lo aprobado o destacado llega a la página pública, con ocultar como fail-safe.

## Requirements

### Requirement: Chat ingest stored in SQLite
The system SHALL ingest Twitch chat messages for the configured channel and store them in SQLite with sender, text, timestamp, and curation status.

#### Scenario: Messages stored while live
- **WHEN** the channel is configured and chat is active
- **THEN** incoming messages appear in the store within seconds with status pending.

#### Scenario: No channel configured
- **WHEN** `TWITCH_CHANNEL` is empty or unset
- **THEN** no ingest connection is opened and no rows are written.

### Requirement: Admin moderation page
The system SHALL provide a page under `/admin/` listing recent chat messages with actions to approve, feature, or hide each message, reusing the existing admin Basic Auth.

#### Scenario: Curate a message
- **WHEN** an authenticated moderator opens the chat page and approves or features a message
- **THEN** the message status updates and it becomes eligible for the public feed.

#### Scenario: Hide a message
- **WHEN** an authenticated moderator hides a message
- **THEN** the message never appears in the public feed or the OBS overlay.

#### Scenario: Unauthenticated access
- **WHEN** a visitor without admin credentials requests the chat page or a curation action
- **THEN** the system responds 401 (admin service) or 404 (public service with `PUBLIC_ONLY=1`), same as the existing admin panel.

### Requirement: Public featured feed
The system SHALL expose the approved and featured messages as a public feed fragment for the stream page, showing nothing pending or hidden.

#### Scenario: Feed content
- **WHEN** a visitor loads the featured feed with curated messages present
- **THEN** only approved or featured messages render, newest last, with sender and text escaped.

#### Scenario: Empty feed
- **WHEN** no message has been approved yet
- **THEN** the feed renders an empty state in Spanish instead of pending messages.
