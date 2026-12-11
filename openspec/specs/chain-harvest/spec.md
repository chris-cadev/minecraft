# chain-harvest Specification

## Purpose

Lets players harvest whole trees and ore veins with a single Shift+hold action while keeping every block's yield vanilla-faithful: enchantments, tool durability, and experience behave as if each block had been mined by hand.

## Requirements

### Requirement: Sneak-hold chain break with the correct tool

While sneaking, breaking one log with an axe or one ore/stone block with a pickaxe SHALL break the whole connected tree or vein; without sneaking (or with the wrong tool) only the single targeted block SHALL break.

#### Scenario: Axe fells a tree

- **WHEN** a sneaking player breaks the trunk log of a natural tree with an axe
- **THEN** the connected logs and leaves fall as one harvest, and a non-sneaking break affects only the one block

#### Scenario: Pickaxe mines a vein

- **WHEN** a sneaking player breaks one block of a connected ore vein with a pickaxe
- **THEN** the connected blocks of that vein break together

### Requirement: Vanilla-faithful yield

Every block broken by the chain SHALL drop its items as a manual break would — Fortune and Silk Touch rolls per block, tool durability reduced per block (with low-durability protection preventing accidental tool loss), and experience orbs awarded as when mining by hand.

#### Scenario: Fortune applies per block

- **WHEN** a player chain-mines ore with a Fortune-enchanted pickaxe
- **THEN** each broken block yields its own Fortune roll, durability decreases per block, and the mined XP is awarded

#### Scenario: Low-durability tool is protected

- **WHEN** a player's tool is at the configured low-durability threshold and they start a chain break
- **THEN** the tool does not break mid-chain (plugin tool protection) — or the chain respects the tool's remaining durability

### Requirement: Automatic replanting after felling

After a chain-felled tree, the system SHALL replant a sapling of the felled species at the trunk base, using only the saplings the tree itself dropped and only where the soil is valid; it SHALL NOT conjure saplings the tree did not drop.

#### Scenario: Felled oak replants itself

- **WHEN** a player fells a natural oak tree with the axe chain
- **THEN** an oak sapling from that tree's own drops is planted at the trunk base where the soil allows it

#### Scenario: No sapling dropped, no plant

- **WHEN** a felled tree dropped no saplings or the base has no valid soil
- **THEN** nothing is planted and no sapling is created from nothing

### Requirement: Available to survival players by default

The chain-harvest behavior SHALL be usable by ordinary survival players without operator status, for both Java players and players joining through Geyser/Floodgate.

#### Scenario: Non-op and Bedrock players can use it

- **WHEN** a non-operator Java player or a Bedrock player sneaks and holds a break with the right tool
- **THEN** the chain break triggers exactly as for any other player
