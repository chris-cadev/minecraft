# permissions Specification

## Purpose

Provides a single source of truth for who may use which gameplay command, so player and operator access stays consistent across all gameplay plugins, including Bedrock players joining through Geyser.

## Requirements

### Requirement: Single permissions provider

LuckPerms SHALL be the only permissions plugin on the server; gameplay command access SHALL resolve through it.

#### Scenario: LuckPerms owns all permission checks

- **WHEN** the server boots with the gameplay plugin set installed
- **THEN** LuckPerms is enabled and no second permissions plugin is present

### Requirement: Default player access to gameplay commands

The default player group SHALL grant every non-operator player the player-facing gameplay commands: homes, teleport requests, trading, and waypoints.

#### Scenario: Fresh player can use gameplay commands

- **WHEN** a new non-operator player joins and runs `/sethome`, `/tpa`, `/trade`, and `/waypoints`
- **THEN** every command is accepted without operator status

### Requirement: Bedrock players get the same access

Players joining through Floodgate SHALL receive the same default gameplay permissions as Java players.

#### Scenario: Floodgate player uses a gameplay command

- **WHEN** a Bedrock player runs a gameplay command such as `/tpa`
- **THEN** it behaves exactly as for a Java player

### Requirement: Operator access unchanged

Operators SHALL retain full access to all plugin administration commands.

#### Scenario: Operator admin command works

- **WHEN** an operator runs an admin command of an installed gameplay plugin
- **THEN** the command succeeds
