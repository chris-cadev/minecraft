# waypoints Specification

## Purpose

Lets players mark locations and share them so everyone can find them in-game, with indicators rendered server-side so no client mod is required and Bedrock players see them too.

## Requirements

### Requirement: Personal waypoint management

Players SHALL be able to create, list, and delete named waypoints at their current location through the waypoint command/GUI.

#### Scenario: Player creates and deletes a waypoint

- **WHEN** a player sets a waypoint named `base` and later deletes it
- **THEN** it appears in their list after creation and is gone after deletion

### Requirement: Public sharing of waypoints

A player SHALL be able to publish a waypoint so that all players can see it.

#### Scenario: Public waypoint visible to others

- **WHEN** a player makes a waypoint public
- **THEN** other players can see that waypoint in their own list

### Requirement: In-game direction indicators without a client mod

Selected or public waypoints SHALL be shown in-game through server-side indicators (bossbar direction, beacon beam, or compass), requiring no client-side mod, and SHALL be visible to Bedrock players.

#### Scenario: Java player follows a waypoint

- **WHEN** a Java player selects a waypoint
- **THEN** an in-game indicator shows the direction toward it without any client mod installed

#### Scenario: Bedrock player sees the same indicator

- **WHEN** a Bedrock player selects or views a public waypoint
- **THEN** the indicator is shown to them as well

### Requirement: Waypoint plugin runs on the server's Paper version

The waypoint capability SHALL be provided by a plugin that loads successfully on the server's current Paper version; if the primary pick fails to load, an alternative SHALL be substituted and verified before the change is complete.

#### Scenario: Primary plugin incompatible

- **WHEN** the primary waypoint plugin fails its boot test on the server's Paper version
- **THEN** an alternative waypoint plugin that supports that version is installed and verified instead
