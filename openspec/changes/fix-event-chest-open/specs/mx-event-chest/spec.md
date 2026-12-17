# Spec Delta

## ADDED Requirements

### Requirement: Event chest opens despite protections

Opening the event chest SHALL work even when the surrounding region denies building or another plugin cancels block interaction, and the shared vanilla chest inventory SHALL never be shown. If the interaction reaches the plugin already cancelled, the attempt SHALL be logged with player, location, held item and sneaking state.

#### Scenario: Plaza region denies building
- **WHEN** a player right-clicks the event chest inside a region with building denied
- **THEN** the per-player event view opens and the shared chest inventory is never shown

#### Scenario: Held block or sneaking
- **WHEN** a player opens the chest while holding a block or while sneaking
- **THEN** the per-player view opens instead of attempting block placement

#### Scenario: Cancelled interaction is diagnosed
- **WHEN** the interaction reaches the plugin already cancelled
- **THEN** the plugin logs player, location, held item and sneaking state

### Requirement: Concurrent per-player chest views

Two players opening the event chest at the same time SHALL each get an independent view; a claim or inventory change in one SHALL NOT change what the other sees.

#### Scenario: Simultaneous opens
- **WHEN** two players open the event chest before either closes it
- **THEN** each sees the full event loot and one claiming does not reduce the other's view
