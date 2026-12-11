# container-protection Specification

## Purpose

Protects storage and doors from theft and griefing with a flow beginners can use without learning commands or crafting signs, while letting owners share specific blocks with friends.

## Requirements

### Requirement: Command-free GUI locking

Players SHALL be able to lock and unlock supported containers and doors by opening the protection GUI with sneak + interact; no command, sign, or special item is required.

#### Scenario: Beginner locks a chest

- **WHEN** a player sneak-right-clicks their chest and locks it in the GUI
- **THEN** the chest is protected and other players cannot open it

### Requirement: Per-block friend sharing

The owner SHALL be able to add and remove friends per block; friends can open and use the block, while non-friends SHALL be denied opening, breaking, and hopper extraction.

#### Scenario: Friend is granted access

- **WHEN** the owner adds a friend to a locked chest
- **THEN** the friend can open and take from it while a stranger still cannot

#### Scenario: Hopper cannot drain a locked chest

- **WHEN** a hopper is placed under a locked chest by a non-friend
- **THEN** no items are extracted

### Requirement: Operator moderation

Operators SHALL be able to inspect and unlock any protected block to recover or moderate abandoned builds.

#### Scenario: Operator unlocks an orphaned chest

- **WHEN** an operator uses the admin unlock flow on a chest whose owner has left
- **THEN** the chest becomes accessible again

### Requirement: Bedrock parity for locking

Locking and friend management SHALL work for players joining through Geyser/Floodgate.

#### Scenario: Bedrock player locks a barrel

- **WHEN** a Bedrock player locks a barrel and adds a friend through the GUI
- **THEN** the lock and friend list behave as for a Java player
