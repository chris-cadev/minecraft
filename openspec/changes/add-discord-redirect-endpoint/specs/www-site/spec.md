# Spec Delta

## ADDED Requirements

### Requirement: Discord invite goes through the shortcut

The system SHALL point every public Discord invite call-to-action to the internal `/discord` shortcut instead of a hard-coded `discord.gg` URL.

#### Scenario: Homepage Discord button uses the shortcut

- **WHEN** a visitor opens the home page
- **THEN** the Discord section call-to-action links to `/discord`, not to a hard-coded invite URL

#### Scenario: Invite rotates without code changes

- **WHEN** the operator changes only `DISCORD_INVITE_URL` and restarts the www service
- **THEN** the system sends visitors to the new invite via `/discord` with no code edit
