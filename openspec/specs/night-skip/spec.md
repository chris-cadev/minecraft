# night-skip Specification

## Purpose

Skips the night on the survival server once a fifth of active players are asleep, using the vanilla gamerule instead of a sleep plugin, with no effect on the creative instance.

## Requirements

### Requirement: 20 percent sleep threshold on survival

The survival overworld SHALL have `players_sleeping_percentage` set to 20, so the night skips to morning once at least 20% of active players are sleeping (vanilla still requires at least one sleeper).

#### Scenario: Threshold reached skips the night

- **WHEN** at least 20% of the active players in the survival overworld are in bed
- **THEN** the night skips and the world advances to morning

#### Scenario: Below threshold keeps the night

- **WHEN** fewer than 20% of active players (and none beyond the required minimum) are sleeping
- **THEN** the night continues as normal

### Requirement: Rule persists across restarts and deploys

The gamerule SHALL be applied by the system and SHALL survive server restarts and redeploys; deploy SHALL never reset it.

#### Scenario: Redeploy keeps the rule

- **WHEN** deploy runs and the server restarts
- **THEN** `players_sleeping_percentage` is still 20 on the survival overworld

### Requirement: Creative instance unaffected

The creative instance SHALL keep the vanilla default sleep behavior.

#### Scenario: Creative night behaves as before

- **WHEN** night falls on the creative instance
- **THEN** its sleep threshold is unchanged from the vanilla default
