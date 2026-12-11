# spawn-event-loot Specification

## Purpose

Gives every player their date loot exactly once per event from the spawn plaza or remotely, with a next-day repesca and reminders only inside the window.

## Requirements

### Requirement: One claim per player per event

Each player SHALL receive an event's loot at most once per window, whether claimed in person or remotely; a second attempt SHALL be rejected naming the event already claimed.

#### Scenario: First claim succeeds
- **WHEN** a player claims an active event for the first time
- **THEN** they receive the full loot with year name and lore

#### Scenario: Second claim rejected
- **WHEN** a player who already claimed tries again in the same window
- **THEN** nothing more is given and they are told the event is already claimed

### Requirement: Presencial plaza claim with remote fallback

The spawn plaza SHALL offer the loot in person (per-player copy, never emptied by the first player) and `/reclamo` SHALL give the same base loot remotely; the presencial claim MAY add a small bonus (e.g. extra rockets).

#### Scenario: Plaza gives a per-player copy
- **WHEN** two players claim at the plaza chest one after another
- **THEN** each receives their own full copy and the chest is never left empty

#### Scenario: Remote claim matches base loot
- **WHEN** a player far from spawn runs `/reclamo` during the window
- **THEN** they receive the same base loot as the plaza minus only the presencial bonus

### Requirement: D-plus-one repesca

A repesca chest SHALL appear at spawn on the day after the window's main days for the grandes, giving the same 1x loot to players who missed it, then close with the window.

#### Scenario: Missed player recovers next day
- **WHEN** a player who never claimed enters on the repesca day
- **THEN** they can still claim the event's 1x loot before the window closes

### Requirement: Join and periodic reminders only in window

Players who have not claimed SHALL be notified on join and by periodic broadcast during the window; no event message SHALL be sent outside any window.

#### Scenario: Join message only when unclaimed
- **WHEN** a player without a claim joins during an active window
- **THEN** they are told where the plaza is and how to claim

#### Scenario: Silence outside windows
- **WHEN** no event window is active
- **THEN** no event broadcast or join message is sent

### Requirement: Loot is useful, thematic, and commemorative

Grande loot SHALL be usable in survival (iron tier with light enchant at most, food, rockets, torches, tools), SHALL reference its date with vanilla thematic items (e.g. Muertos: bread as pan de muerto, orange flowers as cempasúchil, candle/soul torch as veladora, bone for dogs, pumpkin; Año Nuevo: firework rockets/stars), and SHALL carry the event year in name and lore; it SHALL NOT contain diamond, netherite, elytra, or totems.

#### Scenario: Loot usable and dated
- **WHEN** a player claims a grande event
- **THEN** the items work in survival and show the event year (e.g. "Grito 2026")

#### Scenario: Loot references its date
- **WHEN** a player claims Muertos
- **THEN** the loot includes pan (bread), flowers, candle light, and bones alongside the dated tool
- **WHEN** a player claims Año Nuevo
- **THEN** the loot centers on pirotecnia (rockets/stars) plus party food

### Requirement: Collectible in every grande

Every grande window SHALL include one collectible keepsake that is distinct per year (e.g. named plaque, banner, head, ornament, or written book with the event story and year in title/lore) alongside the usable loot; the collectible SHALL NOT give gameplay advantage.

#### Scenario: Collectible kept per year
- **WHEN** a player claims two different years of the same grande (e.g. Muertos 2026 and Muertos 2027)
- **THEN** each year's collectible is visually distinct and both can be kept and displayed

### Requirement: Bedrock parity for claims and messages

Plaza chest, `/reclamo`, and all event messages SHALL work identically for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player claims remotely
- **WHEN** a Bedrock player runs `/reclamo` during a window
- **THEN** they receive loot exactly as a Java player does
