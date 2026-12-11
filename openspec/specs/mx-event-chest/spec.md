# mx-event-chest Specification

## Purpose

Makes the fixed plaza chest the per-player 1x claim point for Mexican event loot, with remote claiming through the same state, so nobody can steal loot and nothing ever needs refilling.

## Requirements

### Requirement: Fixed claim chest

The claim chest SHALL be the container at plaza coords `3, 47, 0` in the survival overworld, openable by any player during an active event window.

#### Scenario: Chest opens for anyone in window
- **WHEN** any player opens the chest at `3, 47, 0` during an active event window
- **THEN** they see their own copy of that event's loot

#### Scenario: Chest inert outside windows
- **WHEN** a player opens the chest while no event window is active
- **THEN** no event loot is given and they are told there is no active event

### Requirement: Per-player copy, never emptied

Each opening SHALL present a fresh per-player copy; one player's claim SHALL NOT reduce what the next player sees, and nobody can remove the chest's loot source.

#### Scenario: Consecutive claims each get a full set
- **WHEN** two players open the chest one after another
- **THEN** each receives their own full copy and the chest keeps vending

#### Scenario: Block interactions that would steal or break it
- **WHEN** anyone tries to break the chest, drain it with a hopper, explode it, or move it with a piston
- **THEN** the action is denied and the chest keeps working

### Requirement: One claim per player per event across both paths

Chest and `/reclamo` SHALL share one claim flag per player per event; the first claim from either path consumes the single 1x, and any later attempt SHALL be rejected naming the event already claimed.

#### Scenario: Chest first, remote second
- **WHEN** a player claims at the chest and later runs `/reclamo` in the same window
- **THEN** nothing more is given and they are told the event is already claimed

#### Scenario: Remote first, chest second
- **WHEN** a player runs `/reclamo` and later opens the chest in the same window
- **THEN** nothing more is given and they are told the event is already claimed

### Requirement: Native remote claim

`/reclamo` SHALL give the active event's base loot to the invoking player from anywhere, without travel and without any per-window reconfiguration.

#### Scenario: Remote claim matches chest base loot
- **WHEN** a player far from spawn runs `/reclamo` during the window
- **THEN** they receive the same base loot as the chest minus only the presencial bonus

#### Scenario: Remote claim outside window rejected
- **WHEN** a player runs `/reclamo` with no active window
- **THEN** nothing is given and they are told there is no active event

#### Scenario: Bedrock parity for remote claim
- **WHEN** a Bedrock player runs `/reclamo` during a window
- **THEN** they receive loot exactly as a Java player does

### Requirement: Presencial bonus stays in person

The chest claim SHALL add a small bonus on top of the base loot; `/reclamo` SHALL NOT include it. The bonus SHALL be consumable-only, never a better tier.

#### Scenario: Bonus only at the chest
- **WHEN** a player claims at the chest
- **THEN** they receive base loot plus the event's consumable bonus
- **WHEN** a player claims via `/reclamo`
- **THEN** they receive base loot without the bonus

### Requirement: Loot comes from versioned data

Claimed items SHALL equal the event's configured table (base items with year name/lore plus the collectible, and the bonus table for chest claims); event dates SHALL NOT live in code.

#### Scenario: Claim matches the configured table
- **WHEN** a player claims an event
- **THEN** every item matches that event's configured base table and year marking

### Requirement: Claim state survives restarts and restores

Claim flags SHALL persist per player per event across server restarts and world restores, via on-disk state included in backups.

#### Scenario: Restart keeps claim flags
- **WHEN** the server restarts mid-window after a player claimed
- **THEN** a second claim attempt is still rejected for that player

### Requirement: Next-event query

Players and console SHALL be able to ask when the next event is, getting its name, date, and a human countdown (minutes/hours/days/weeks/months) computed in `America/Tijuana`.

#### Scenario: Next event with countdown
- **WHEN** anyone runs `/proxevento` with no active window
- **THEN** they are told the next event's name and date plus how long until it starts (e.g. "en 7 días")

#### Scenario: Active event shows its end
- **WHEN** anyone runs `/proxevento` during an active window
- **THEN** they are told the event is underway and when it ends with time remaining

#### Scenario: Calendar exhausted fails closed
- **WHEN** anyone runs `/proxevento` after the last configured window
- **THEN** they are told the calendar needs updating instead of inventing a date

### Requirement: Bedrock parity at the chest

Opening the chest and receiving the per-player copy SHALL work identically for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player claims at the chest
- **WHEN** a Bedrock player opens the chest during a window
- **THEN** they receive their full copy just as a Java player does
