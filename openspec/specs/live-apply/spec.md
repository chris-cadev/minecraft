# live-apply Specification

## Purpose

Unifies scattered hot-apply commands into one safe, verified, survival-only task that re-applies live server state without stopping the server.

## Requirements

### Requirement: Unified hot re-apply without restart

The system SHALL provide a single `live:apply` task that re-applies live survival state without stopping or restarting the server, covering the gamerule `players_sleeping_percentage=20` plus the per-plugin reloads `simpletp reload`, `graves reload`, `sort reload`, `cjm reload` and `whitelist reload`.

#### Scenario: One command refreshes live state

- **WHEN** the operator runs `live:apply` while the survival server is running
- **THEN** each allowlisted step runs in order and the night-skip gamerule plus all supported plugin reloads are re-applied without a restart

#### Scenario: Server stopped fails fast

- **WHEN** the operator runs `live:apply` while the survival tmux session is not running
- **THEN** the task aborts with a clear error naming the missing session and changes nothing

### Requirement: Explicit allowlist, never global reload

The system SHALL re-apply only the explicit allowlist above and SHALL never run Paper global `/reload`, PlugMan-style jar reloads, or any plugin outside the allowlist.

#### Scenario: Global reload never runs

- **WHEN** `live:apply` executes
- **THEN** no `reload` or `restart` command is sent to the console outside the allowlisted per-plugin reloads

#### Scenario: Unsupported plugin needs restart

- **WHEN** a plugin outside the allowlist changes config
- **THEN** `live:apply` does not touch it and the operator uses deploy plus restart

### Requirement: Each step verified, failures visible

Each `live:apply` step SHALL verify its own effect by reading back console output or remote config and SHALL abort with a visible error naming the failed step; a prior passing run SHALL be idempotent.

#### Scenario: Gamerule round-trip confirmed

- **WHEN** the gamerule step runs
- **THEN** a query-back confirms `players_sleeping_percentage` is 20 before the next step starts

#### Scenario: Failed step aborts by name

- **WHEN** any step cannot confirm its effect
- **THEN** the task exits non-zero naming that step and later steps do not run

#### Scenario: Dry run changes nothing

- **WHEN** the operator runs `live:apply --dry-run`
- **THEN** the task prints the steps it would run and sends nothing to the server console

### Requirement: Survival-only, creative untouched

`live:apply` SHALL target the survival instance only and SHALL NOT alter the creative instance's gamerules or plugin state.

#### Scenario: Creative night unchanged after live apply

- **WHEN** `live:apply` runs on survival
- **THEN** the creative instance keeps its vanilla default sleep behavior and its configs are untouched
