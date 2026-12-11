# back-teleport Specification

## Purpose

Lets players return to where they died or where they last teleported from, complementing homes and TPA without re-asking another player.

## Requirements

### Requirement: Back to death point

The system SHALL record each player's death location and `/back` SHALL return them there when that is the most recent returnable point.

#### Scenario: Back after death
- **WHEN** a player dies and then runs `/back`
- **THEN** they are teleported to the recorded death location (or nearest safe spot)

### Requirement: Back to last teleport origin

The system SHALL record the origin of each teleport (`/home`, `/tpa`, `/tpahere`) and `/back` SHALL return the player to that origin when no newer death exists.

#### Scenario: Back undoes a teleport
- **WHEN** a player runs `/home` and then runs `/back`
- **THEN** they return to where they were before `/home`

### Requirement: Fifteen-second cooldown

`/back` SHALL enforce a ~15s cooldown per player; use during cooldown SHALL be rejected with the remaining time.

#### Scenario: Cooldown blocks spam
- **WHEN** a player runs `/back` twice within 15 seconds
- **THEN** the second use is rejected and names the remaining wait

### Requirement: Blocked in combat with safe landing

`/back` SHALL be rejected while the player is tagged in combat and SHALL land on the nearest safe spot when the target is buried or dangerous.

#### Scenario: Combat blocks back
- **WHEN** a player in active combat runs `/back`
- **THEN** no teleport occurs and they are told combat blocks it

#### Scenario: Unsafe target lands safe
- **WHEN** the recorded point is now inside blocks or lava
- **THEN** the player lands at the nearest safe spot instead

### Requirement: Bedrock parity for back

`/back` SHALL work identically for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player backs from death
- **WHEN** a Bedrock player dies and runs `/back`
- **THEN** they return just as a Java player does
