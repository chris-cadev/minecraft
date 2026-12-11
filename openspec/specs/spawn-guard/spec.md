# spawn-guard Specification

## Purpose

Guard the survival spawn plaza build (around 0,0, y45 and up) so nobody alters it, while leaving the underground below y45 open for mining and letting everyone walk in — evenly, regardless of gamemode or client.

## Requirements

### Requirement: Cuboid build guard on the plaza

The system SHALL deny block breaking and placing inside the spawn cuboid (x/z within ±4 of 0,0 — blocks -4..4, y from 46 to 65) to every player who is not a region member, including operators and players in Creative gamemode.

#### Scenario: Survival non-op cannot alter the plaza
- **WHEN** a non-op survival player tries to break or place a block inside the cuboid (y46–65)
- **THEN** the action is denied and the block is unchanged

#### Scenario: Op and Creative gamemode also denied
- **WHEN** an operator or a non-op player in Creative gamemode tries to break or place a block inside the cuboid
- **THEN** the action is denied just as for a survival non-op

### Requirement: Open underground and open entry

The system SHALL allow block breaking and placing below y46 inside the same x/z square, and SHALL allow every player to enter, leave, teleport, and respawn inside the cuboid.

#### Scenario: Mining under the plaza stays allowed
- **WHEN** a player mines below y46 within the x/z square
- **THEN** blocks break normally

#### Scenario: Entry and spawn flows unaffected
- **WHEN** a player walks in, runs `/spawn`, or respawns at the world spawn inside the cuboid
- **THEN** they arrive normally and are not pushed out or blocked

### Requirement: Single enforcement, no vanilla overlap

Vanilla spawn protection SHALL be disabled (`0`) on survival so the cuboid is the only build guard and the two cannot disagree.

#### Scenario: No double-handling
- **WHEN** a non-op survival player builds at the plaza edge just outside the cuboid (x/z ±5)
- **THEN** vanilla rules apply alone (allowed), with no second denial layer

### Requirement: Bedrock parity for the guard

The cuboid guard SHALL apply identically to players joining through Geyser/Floodgate.

#### Scenario: Bedrock player denied the same
- **WHEN** a Bedrock non-member tries to break a plaza block
- **THEN** the action is denied just as on Java
