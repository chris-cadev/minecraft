# server-ops Specification

## Purpose

Lets operators grant and revoke Minecraft operator privileges on both instances without restarting any server, through env-driven mise tasks that drive the Paper console.

## Requirements

### Requirement: Hot op grant and revoke per instance

The system SHALL provide tasks that grant (`op`) and revoke (`deop`) operator privileges for a player on a specific instance (survival or creative) by sending Paper console commands to that instance's tmux session, without restarting the server.

#### Scenario: Grant op on survival without restart

- **WHEN** the operator runs the survival op-add task with a player name while the survival server is running
- **THEN** the player gains operator privileges within seconds and the server keeps running with the same Java process

#### Scenario: Revoke op on survival without restart

- **WHEN** the operator runs the survival op-remove task with a player name while the survival server is running
- **THEN** the player loses operator privileges within seconds and the server keeps running with the same Java process

#### Scenario: Grant op on creative without restart

- **WHEN** the operator runs the creative op-add task with a player name while the creative server is running
- **THEN** the player gains operator privileges on creative within seconds and the creative server keeps running

#### Scenario: Instance isolation

- **WHEN** the operator grants op on creative
- **THEN** the survival operator list is unchanged, and vice versa

### Requirement: Safe failure when instance is down

Op tasks targeting a stopped instance SHALL fail fast with a message naming the instance and the command to start it, instead of silently queuing input into a dead tmux session.

#### Scenario: Op while server stopped

- **WHEN** the operator runs an op task for an instance whose tmux session is not running
- **THEN** the task aborts naming the instance and pointing at its start task, and no input is sent anywhere
