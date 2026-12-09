# www-admin-apply Specification

## Purpose

Makes admin approval actually grant in-game access with one click, by calling the host applier and showing each request's apply outcome, while keeping every deploy secret out of the web plane.

## Requirements

### Requirement: Approve triggers the applier
The system SHALL call the host applier when a moderator approves a pending request, deriving the instance from the request's backend and the whitelist variant from its edition (Bedrock → Floodgate `fwhitelist`, Java → vanilla `whitelist`).

#### Scenario: Java approval applies to survival
- **WHEN** a moderator approves a Java request for the principal backend
- **THEN** the system requests `whitelist add` on the survival instance for that nick

#### Scenario: Bedrock approval uses Floodgate variant
- **WHEN** a moderator approves a Bedrock request
- **THEN** the system requests the Floodgate whitelist variant for that gamertag

### Requirement: Apply outcome visible per row
The system SHALL persist the applier outcome on the request (`applied`, `apply-error`, or `instance-down` with timestamp) and show it on the admin row with a retry action; the approval itself is never rolled back by an applier failure.

#### Scenario: Applier down keeps approval
- **WHEN** approval succeeds in SQLite but the applier is unreachable
- **THEN** the system keeps the request approved, marks it `apply-error`, and offers retry

#### Scenario: Retry succeeds later
- **WHEN** a moderator retries a request marked `instance-down` after the server starts
- **THEN** the system re-calls the applier and marks it `applied` on success

#### Scenario: Manual command names the instance
- **WHEN** a row shows its manual fallback command
- **THEN** each command is prefixed with its instance (e.g. `[survival] whitelist add Nick`)

#### Scenario: Reopen returns to the approve queue
- **WHEN** a moderator reopens a decided request
- **THEN** the system resets it to pending with decision and apply outcome cleared, and it appears again in the pending table

### Requirement: No deploy secrets in the web plane
The system SHALL NOT ship SSH keys, `.env` deploy files, or tunnel secrets in any web container; the admin plane holds only the single-purpose `APPLIER_TOKEN`.

#### Scenario: Public image has no secrets
- **WHEN** the web images are inspected
- **THEN** they contain no SSH keys, deploy env files, or tunnel secrets
