# spawn-lobby Specification

## Purpose

Lets every player return quickly to the survival lobby / world spawn with a short alias, reusing already-installed teleport infrastructure instead of a new plugin.

## Requirements

### Requirement: Spawn alias to lobby

The system SHALL provide `/spawn` teleporting the player to the survival world spawn / lobby point, landing on the nearest safe spot when the exact point is blocked.

#### Scenario: Alias reaches the lobby
- **WHEN** a player runs `/spawn` from the wild
- **THEN** they arrive at the survival lobby / world spawn (or nearest safe spot)

#### Scenario: Blocked point lands safe
- **WHEN** the lobby point is temporarily obstructed
- **THEN** the player lands at the nearest safe spot instead of inside blocks

### Requirement: Single source of truth with waypoint

`/spawn` and the public `Spawn` waypoint (where available) SHALL point at the same lobby coordinates so they cannot drift apart.

#### Scenario: Alias and waypoint agree
- **WHEN** a player lists public destinations and runs `/spawn`
- **THEN** both the `Spawn` waypoint and the alias resolve to the same lobby point

### Requirement: Bedrock parity for spawn

`/spawn` SHALL work identically for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player reaches lobby
- **WHEN** a Bedrock player runs `/spawn`
- **THEN** they arrive at the lobby just as a Java player does
