# spawn-travel Specification

## Purpose

Lets every player reach the event plaza quickly through a public spawn destination, by waypoint and by a short alias, without breaking existing teleport rules.

## Requirements

### Requirement: Public spawn destination

A public `Spawn` destination SHALL exist at the event plaza and be visible to all players for the whole life of this change.

#### Scenario: Player lists spawn
- **WHEN** a player lists public destinations during any event
- **THEN** `Spawn` appears and points at the plaza

### Requirement: Spawn alias with safe landing

`/spawn` SHALL teleport the player to the plaza, landing on the nearest safe spot when the exact point is blocked, with the same cooldown and combat rules as other teleports.

#### Scenario: Alias reaches the plaza
- **WHEN** a player runs `/spawn` from the wild
- **THEN** they arrive at the event plaza (or nearest safe spot)

#### Scenario: Blocked point lands safe
- **WHEN** the plaza point is temporarily obstructed
- **THEN** the player lands at the nearest safe spot instead of inside blocks

### Requirement: Bedrock parity for spawn travel

`/spawn` and the waypoint path SHALL work identically for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player reaches the plaza
- **WHEN** a Bedrock player runs `/spawn` during an event
- **THEN** they arrive at the plaza just as a Java player does
