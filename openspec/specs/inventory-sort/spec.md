# inventory-sort Specification

## Purpose

Lets players tidy inventories and chests with one gesture on PC and one command everywhere else, including Bedrock mobile where middle-click does not exist.

## Requirements

### Requirement: Wheel-click sorts the open container

Middle-click (mouse wheel) on an open inventory or chest SHALL sort its contents without moving items between player and container.

#### Scenario: Wheel sorts a chest
- **WHEN** a Java player middle-clicks inside an open chest
- **THEN** that chest's stacks compact and order while the player inventory is untouched

### Requirement: Sort command everywhere

`/sort` SHALL sort the currently open inventory or chest, or the player's own inventory when nothing is open, so Bedrock players get the same result without a wheel.

#### Scenario: Command sorts without wheel
- **WHEN** a Bedrock player with a messy inventory runs `/sort`
- **THEN** their inventory compacts and orders just as wheel-click does on Java

### Requirement: Respects container locks

Sorting SHALL NOT bypass BlockProt locks or move items out of a chest the sorter may not open; sorting someone else's locked chest SHALL be denied.

#### Scenario: Locked chest stays private
- **WHEN** a non-friend tries to sort a locked chest
- **THEN** the sort is denied and the contents are unchanged

### Requirement: Bedrock GUI parity

Any sort button rendered in the chest GUI SHALL be usable through Geyser, and `/sort` SHALL remain the guaranteed path where the button does not translate.

#### Scenario: Bedrock sorts via command when button missing
- **WHEN** the GUI sort button is not usable from a Bedrock client
- **THEN** `/sort` on the same open chest still produces the sorted result
