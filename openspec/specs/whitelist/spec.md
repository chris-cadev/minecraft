# whitelist Specification

## Purpose

Lets operators add, remove, and list whitelisted players on both Minecraft instances without restarting any server, through env-driven mise tasks that drive the Paper console.

## Requirements

### Requirement: Hot whitelist add and remove per instance

The system SHALL provide tasks that add and remove players from the whitelist of a specific instance (survival or creative) by sending Paper console commands to that instance's tmux session, without restarting the server.

#### Scenario: Add player to survival without restart

- **WHEN** the operator runs the survival whitelist-add task with a player name while the survival server is running
- **THEN** the player is whitelisted within seconds and the server keeps running with the same Java process

#### Scenario: Remove player from creative without restart

- **WHEN** the operator runs the creative whitelist-remove task with a player name while the creative server is running
- **THEN** the player is removed and the creative server keeps running with the same Java process

#### Scenario: Instance isolation

- **WHEN** the operator adds a player to creative
- **THEN** the survival whitelist is unchanged, and vice versa

### Requirement: Whitelist status and reload

The system SHALL provide tasks to list the current whitelist and to force a re-read of `whitelist.json` from disk (`whitelist reload`) per instance, so hand-edited files take effect immediately.

#### Scenario: List shows current entries

- **WHEN** the operator runs the whitelist-list task for an instance
- **THEN** the output reflects the entries Paper currently enforces for that instance

#### Scenario: Edited file takes effect on reload

- **WHEN** the operator edits `whitelist.json` and runs the whitelist-reload task for that instance
- **THEN** the edited entries are enforced without any restart

### Requirement: Safe failure when instance is down

Whitelist tasks targeting a stopped instance SHALL fail fast with a message naming the instance and the command to start it, instead of silently queuing input into a dead tmux session.

#### Scenario: Add while server stopped

- **WHEN** the operator runs whitelist-add for an instance whose tmux session is not running
- **THEN** the task aborts naming the instance and pointing at its start task, and no input is sent anywhere
