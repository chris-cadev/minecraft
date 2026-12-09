# whitelist-applier Specification

## Purpose

Lets an already-authenticated admin plane apply in-game whitelisting on labserv001 through a minimal host-local HTTP service, without SSH keys or deploy secrets ever entering a container.

## Requirements

### Requirement: Authenticated apply endpoint
The system SHALL expose `POST /apply` bound to loopback only, requiring a Bearer `APPLIER_TOKEN` compared in constant time, and SHALL reject missing or wrong tokens with 401 without revealing whether any instance or player exists.

#### Scenario: Valid token applies
- **WHEN** a request arrives with the correct bearer token and a valid body
- **THEN** the system processes it and answers 200 with a JSON outcome

#### Scenario: Wrong token rejected
- **WHEN** a request arrives with a missing or incorrect bearer token
- **THEN** the system answers 401 with no player or instance information

### Requirement: Strict input validation
The system SHALL accept only instances from a fixed allowlist and player names matching the edition: Java `^[A-Za-z0-9_]{3,16}$`, Bedrock gamertags of 1–32 chars from letters, numbers, spaces, `_` and `-`; anything else is a 400 and nothing executes.

#### Scenario: Java nick accepted
- **WHEN** the body is `{instance: "survival", player: "Lucia_7", bedrock: false}`
- **THEN** the system accepts it for execution

#### Scenario: Injection rejected
- **WHEN** the player contains shell metacharacters such as `;`, `$`, backticks or newlines
- **THEN** the system answers 400 and executes nothing

### Requirement: RCON execution with game confirmation
The system SHALL execute by sending the console command over the instance's RCON connection (pure-socket client, no shell, no tmux, bounded timeout), and SHALL report `applied` only when the game output confirms it (vanilla `Added ... to the whitelist` / `already whitelisted`; Bedrock: non-empty output with no error markers). Unreachable RCON SHALL report `instance-down` without sending anything; rejected RCON auth SHALL report `error`.

#### Scenario: Instance down fails fast
- **WHEN** the target RCON port refuses the connection
- **THEN** the system answers 200 with `{ok: false, state: "instance-down"}` and sends no input anywhere

#### Scenario: Confirmed apply
- **WHEN** RCON answers `Added Lucia_7 to the whitelist`
- **THEN** the system answers 200 with `{ok: true, state: "applied"}`

#### Scenario: No secrets in logs
- **WHEN** any request succeeds or fails
- **THEN** the system logs instance, player and outcome but never the token, RCON passwords or any secret

### Requirement: Idempotent re-apply
The system SHALL treat a repeated apply of an already-whitelisted player as success (`applied`), since Paper's `whitelist add` is idempotent, so admin retries are always safe.

#### Scenario: Retry after success
- **WHEN** the same valid body is applied twice
- **THEN** the system answers `applied` both times
