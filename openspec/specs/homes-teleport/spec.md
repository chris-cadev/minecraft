# homes-teleport Specification

## Purpose

Lets players live anywhere and meet up: named homes with no limit, plus consent-based teleport requests between players, usable from both Java and Bedrock clients.

## Requirements

### Requirement: Unlimited named homes

All players SHALL be able to create, list, teleport to, and delete named homes (`/sethome`, `/home`, `/homes`, `/delhome`) with no configured limit on the default group.

#### Scenario: Player sets many homes

- **WHEN** a player sets more homes than any default cap would allow
- **THEN** every home is saved and teleportable without a limit error

### Requirement: Consent-based teleport requests

`/tpa` and `/tpahere` SHALL move a player only after the target accepts the request; denied or expired requests SHALL NOT teleport anyone.

#### Scenario: Accepted request teleports

- **WHEN** player A runs `/tpa B` and player B accepts
- **THEN** player A is teleported to player B

#### Scenario: Denied or expired request does nothing

- **WHEN** player A runs `/tpa B` and B denies or never answers within the timeout
- **THEN** no teleport occurs and A is told the request was denied or expired

### Requirement: Safe landing on teleport

Home and teleport-request arrivals SHALL land the player at a safe spot rather than inside blocks, lava, or the void.

#### Scenario: Unsafe home destination

- **WHEN** a player teleports to a home whose spot is now buried or dangerous
- **THEN** the player is placed at the nearest safe spot instead

### Requirement: Bedrock parity for homes and TPA

Homes and teleport requests SHALL work identically for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player sets a home

- **WHEN** a Bedrock player runs `/sethome` and later `/home`
- **THEN** the home is saved and the teleport works as for a Java player
