# mx-event-calendar Specification

## Purpose

Defines every Mexican date the server celebrates as a calendar window with its loot, so events open and close automatically without code changes per date.

## Requirements

### Requirement: Event windows in America/Tijuana

Each listed date SHALL be active as a window of days in the `America/Tijuana` timezone, opening at 00:00 on the first day and closing at 23:59 on the last day.

#### Scenario: Window opens on the listed start day
- **WHEN** the date in America/Tijuana reaches the first day of a window (e.g. 14 feb)
- **THEN** that event becomes active and its loot becomes claimable

#### Scenario: Window closes after the last day
- **WHEN** the date in America/Tijuana passes the last day of a window
- **THEN** the event becomes inactive and its loot is no longer claimable

### Requirement: Full date list with tiers

The calendar SHALL contain the 8 grandes windows with full loot and the chicas list with broadcast plus mini-detalle, exactly as listed in the proposal.

#### Scenario: Grande has loot
- **WHEN** a grande window (e.g. Grito 14–17 sep) is active
- **THEN** its full themed loot table is available to claim

#### Scenario: Chica has no full loot
- **WHEN** a chica date (e.g. 24 feb Bandera) is active
- **THEN** only its broadcast and mini-detalle are available, never the grande loot table

### Requirement: Every window has date-themed items

Every calendar window, grande or chica, SHALL give only items that reference its date: grandes give the full themed table plus collectible, chicas give at least one thematic mini-detalle (e.g. 24 feb Bandera: banner; 5 may Puebla: battle food; 12 dic Guadalupe: flowers/candles). A window SHALL NOT reuse another date's theme or give generic undated loot.

#### Scenario: Chica mini-detalle is thematic
- **WHEN** a player claims the 24 feb Bandera window
- **THEN** the mini-detalle references the flag (banner), not a generic gift

#### Scenario: No generic loot passes
- **WHEN** any window's loot table is reviewed
- **THEN** every item maps to that date's symbols, food, or colors

### Requirement: Movable dates resolved per year

Movable dates (Semana Santa, Carnaval) SHALL resolve to the current year's dates and be published in the calendar before their window opens.

#### Scenario: Movable week published
- **WHEN** the current year's Semana Santa dates are known
- **THEN** the calendar shows that year's window before it opens
