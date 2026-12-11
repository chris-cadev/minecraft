# server-localization Specification

## Purpose

Keeps every string a player sees in-game Spanish-first across both Minecraft instances, honors the player's own client language where a plugin supports per-player locales, and guarantees a fresh provision comes up Spanish instead of regenerating English plugin defaults.

## Requirements

### Requirement: Spanish server-list MOTD

The system SHALL render the server-list MOTD in Spanish on both the survival and creative instances, and the same Spanish MOTD SHALL be what Bedrock players see through Geyser's MOTD passthrough.

#### Scenario: Survival shows a Spanish MOTD

- **WHEN** a player opens the multiplayer server list for the survival instance
- **THEN** the MOTD shown is the Spanish text, not `A Minecraft Server`

#### Scenario: Bedrock sees the same MOTD as Java

- **WHEN** a Bedrock player pings the survival instance through Geyser
- **THEN** the MOTD displayed is the same Spanish text shown to Java players, because Geyser passes the Java MOTD through

#### Scenario: Creative is localized too

- **WHEN** a player pings the creative instance
- **THEN** its MOTD is the Spanish text as well, independent of survival

### Requirement: Spanish kick, shutdown, and broadcast messages

The system SHALL render the player-facing messages defined by Spigot, Bukkit, Paper, and the stop broadcast in Spanish: the not-whitelisted kick, unknown-command, server-full, outdated-client, outdated-server, and restart messages, the shutdown message, the no-permission message, the connection-throttle kick, and the `Server stopping in 5s...` announcement.

#### Scenario: Non-whitelisted player is kicked in Spanish

- **WHEN** a player who is not whitelisted tries to join an instance with the whitelist enforced
- **THEN** the kick reason displayed is the Spanish text, not `You are not whitelisted on this server!`

#### Scenario: Full and outdated servers answer in Spanish

- **WHEN** a player joins a full instance, or connects with a mismatched client version
- **THEN** the message they receive is Spanish rather than the English Spigot default

#### Scenario: Shutdown and stop announce in Spanish

- **WHEN** the server is stopped through the normal stop flow while players are online
- **THEN** they first see the Spanish stopping announcement, and a later disconnect shows the Spanish shutdown message instead of `Server closed`

#### Scenario: Denied command answers in Spanish

- **WHEN** a player without the required permission runs a protected command
- **THEN** the denial message they receive is Spanish rather than the English Paper default

### Requirement: Spanish AuthMe login and registration text

The system SHALL render AuthMe's post-login welcome message, the server name used by its placeholders, and its dialog cancellation prompts in Spanish, and the registration prompt that links to the project website SHALL link to the real site rather than `http://www.example.com/`.

#### Scenario: Welcome message is Spanish and points at the real site

- **WHEN** a player finishes `/login`
- **THEN** they receive a Spanish welcome message whose server-name placeholder resolves to Spanish text, not `Welcome {PLAYER} on {SERVER} server` / `Your Minecraft Server`

#### Scenario: Canceling a login dialog speaks Spanish

- **WHEN** a player cancels AuthMe's login or registration dialog
- **THEN** the confirmation they see is Spanish rather than `You have canceled the login.`

#### Scenario: Registration prompt links to the real site

- **WHEN** an unregistered player is told to register via the `reg_only` message
- **THEN** the URL in that Spanish message is the project's own site, not the `example.com` placeholder

### Requirement: Spanish Bedrock disconnect messages

The system SHALL render Floodgate's invalid-key and invalid-arguments disconnect messages in Spanish on both instances, so a Bedrock player rejected by Floodgate is told what happened in Spanish.

#### Scenario: Rejected Bedrock connection explains itself in Spanish

- **WHEN** a Bedrock player connects to an instance with an invalid Floodgate key
- **THEN** the disconnect reason shown is Spanish rather than `Please connect through the official Geyser`

### Requirement: Spanish default locale with the player's own language as fallback

The system SHALL configure Geyser and Floodgate to default to the Spanish locale instead of inheriting the host's system locale or `en_US`, and SHALL keep AuthMe on `messagesLanguage: es` with `perPlayerLocale` enabled so Spanish is the server default while a client that ships its own translation still receives its own language.

#### Scenario: Bedrock plugin defaults resolve to Spanish

- **WHEN** Geyser or Floodgate needs a locale because the client's requested one is unavailable
- **THEN** they fall back to Spanish rather than to the host system language or `en_US`

#### Scenario: A Spanish-client player gets Spanish AuthMe messages

- **WHEN** a player whose game language is Spanish registers or logs in
- **THEN** AuthMe messages arrive in Spanish

#### Scenario: A client with its own translation keeps it

- **WHEN** a player whose game language AuthMe supports registers or logs in
- **THEN** AuthMe messages arrive in that player's language, with Spanish used only when the player's locale has no translation

### Requirement: Localization is repo-managed and survives a fresh provision

The Spanish text SHALL be single-sourced in the repository and applied by the existing deploy path to both instances, SHALL be idempotent so repeated deploys neither duplicate nor lose settings, and SHALL result in Spanish text after a fresh provision that has never run before.

#### Scenario: Fresh provision comes up Spanish

- **WHEN** a brand-new instance directory is provisioned and started for the first time
- **THEN** the MOTD, kicks, welcome, and disconnect messages are Spanish without any hand-editing on the remote host

#### Scenario: Repeated deploys are harmless

- **WHEN** the deploy path runs twice in a row against an already-localized instance
- **THEN** the configuration still holds exactly one value per localized setting and the server still boots

#### Scenario: Both instances are covered

- **WHEN** the survival deploy and the creative deploy each run
- **THEN** each instance ends up with its own Spanish text, with no cross-instance coupling

### Requirement: Localization leaves non-text configuration untouched

Spanish localization SHALL NOT modify config keys, enum values, or the `<lang:...>` translation components that each player's own game client renders, and the server SHALL still boot with valid configuration after localization is applied.

#### Scenario: Server boots after localization

- **WHEN** an instance is localized and then started
- **THEN** Paper reads its configuration without error and gameplay behaves as before

#### Scenario: Client-rendered text still follows the player's game language

- **WHEN** a player whose game language is English sees a vanilla death or disconnect message rendered from a `<lang:...>` component
- **THEN** that message still appears in that player's own game language, as unchanged behavior
