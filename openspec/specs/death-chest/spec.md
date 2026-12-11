# death-chest Specification

## Purpose

Preserves a player's drops and XP on death in a protected, recoverable chest so dying is a setback to walk back from, not a rage-quit.

## Requirements

### Requirement: Protected death chest on death

When a player dies with items, the system SHALL place those drops into a protected chest at or near the death spot instead of scattering them, visible only to the owner, with coordinates messaged to the player.

#### Scenario: Death creates an owned chest
- **WHEN** a player dies with a non-empty inventory in survival
- **THEN** a chest appears at or near the death spot containing the drops and the player receives its coordinates

#### Scenario: Stranger cannot loot
- **WHEN** a different player tries to open someone else's death chest
- **THEN** access is denied and the contents stay intact

### Requirement: Seven-chest cap with FIFO

Each player SHALL keep at most 7 live death chests; creating an 8th SHALL free the oldest one first, warning the player which one was released.

#### Scenario: Eighth death frees the oldest
- **WHEN** a player with 7 live chests dies again
- **THEN** the oldest chest is released with its contents and the player is warned, and the new chest is stored

### Requirement: Experience preserved

The system SHALL store the player's XP levels in the death chest and restore them on recovery rather than dropping orbs in the world.

#### Scenario: Levels return on loot
- **WHEN** a player recovers their death chest
- **THEN** the stored XP levels are restored to the player

### Requirement: Recovery by break or back command

The owner SHALL recover the chest by breaking it (or opening it, per plugin) or by returning with `/back`; breaking SHALL drop nothing into the world beyond giving the items to the player.

#### Scenario: Break recovers everything
- **WHEN** the owner breaks their death chest
- **THEN** all stored items and XP are returned to the owner

#### Scenario: Void and lava deaths stay recoverable
- **WHEN** a player dies in the void, lava, or cactus
- **THEN** the chest is placed at the nearest safe reachable spot or a rescue path exists instead of losing everything silently
