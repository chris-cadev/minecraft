# player-trade Specification

## Purpose

Lets players exchange items directly with zero scam risk and no economy: a two-sided GUI where nothing moves until both players confirm.

## Requirements

### Requirement: Two-sided confirmed trade

`/trade <player>` SHALL open a shared trade GUI where each side offers items, and items SHALL transfer only after both players confirm.

#### Scenario: Both sides confirm

- **WHEN** players A and B each place items and both click confirm
- **THEN** A's offered items go to B and B's offered items go to A

#### Scenario: Only one side confirms

- **WHEN** player A confirms but player B has not
- **THEN** no items transfer

### Requirement: Interruptions return all items

A cancel, decline, disconnect, or move-out-of-range by either player SHALL abort the trade and return every offered item to its owner, with nothing lost or duplicated.

#### Scenario: Player disconnects mid-trade

- **WHEN** a player disconnects while items sit in the trade GUI
- **THEN** all offered items return to their original owners

### Requirement: Bedrock parity for trading

Trading SHALL work between a Bedrock player and a Java player.

#### Scenario: Cross-platform trade completes

- **WHEN** a Bedrock player and a Java player complete a trade
- **THEN** items transfer correctly on both sides
