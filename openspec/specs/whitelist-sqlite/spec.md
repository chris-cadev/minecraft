# whitelist-sqlite Specification

## Purpose

Keeps the www SQLite request table truthful when operators manage the whitelist from the laptop CLI, applying the same state transitions the admin panel uses.

## Requirements

### Requirement: CLI add reconciles matching requests

After a successful in-game `whitelist add`, the system SHALL update every request row whose nick matches case-insensitively: `pending` rows become `approved`, and both `pending` and `approved` rows get `apply_state='applied'`, the CLI-built `apply_target`, and `applied_at` set, mirroring the admin approve path.

#### Scenario: Pending request auto-approved by CLI add

- **WHEN** a `pending` request for nick `Alex` exists and the operator runs CLI add for `alex` on either instance and the game confirms
- **THEN** that row is `approved` + `applied` with an `apply_target` naming the instance and player

#### Scenario: Already-approved request marked applied

- **WHEN** an `approved` row with `apply_state='pending'` matches the added nick and the game confirms
- **THEN** the row becomes `applied` with `applied_at` set and the decision history otherwise unchanged

#### Scenario: No matching request

- **WHEN** no row matches the added nick and the game confirms
- **THEN** the DB is untouched and the operator is told no request matched

### Requirement: CLI remove records a decided state

After a successful in-game `whitelist remove`, the system SHALL move every `approved` row matching the nick (case-insensitive) to `rejected` with a note recording the CLI revoke, leaving `apply_state` history intact.

#### Scenario: Approved access revoked from CLI

- **WHEN** an `approved`+`applied` row for nick `Alex` exists and the operator runs CLI remove and the game confirms
- **THEN** the row is `rejected` with a CLI-revoke note and its `apply_state` still reads `applied`

#### Scenario: Remove with no approved match changes nothing

- **WHEN** no `approved` row matches the removed nick
- **THEN** the DB is untouched (pending rows stay pending) and the operator is told

### Requirement: DB writes never break the in-game path

Reconciliation SHALL run only after the game confirms, SHALL fail visibly without rolling back the in-game change, and SHALL never write when the in-game command fails or the instance is down.

#### Scenario: DB unreachable after successful add

- **WHEN** the in-game add succeeds but the SQLite write fails
- **THEN** the operator gets a clear DB error naming the row state as unknown, the player stays whitelisted in-game, and admin retry remains the repair path
