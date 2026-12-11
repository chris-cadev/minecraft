# www-whitelist Specification

## Purpose

Whitelist intake and moderation that behaves like the reference form and admin screen but persists to SQLite, so player requests survive restarts and staff can review them in a separate local admin area.

## Requirements

### Requirement: Reference whitelist form behavior
The system SHALL present the reference whitelist form section (nickname, contact, motive fields with floating labels) with Spanish required-field and format validation that preserves entered values, shows field-level errors with styles via PRG, guarantees single storage per idempotency key, and shows a confirmation state only on real success.

#### Scenario: Valid whitelist submission
- **WHEN** a visitor submits the form with all required fields valid, a valid `__firma`, and an unused `__llave`
- **THEN** the system stores the request as pending once and responds 303 to `/#confirmacion`

#### Scenario: Invalid whitelist submission
- **WHEN** a visitor submits the form with a missing or malformed field, an invalid `__firma`, or an expired key
- **THEN** the system responds 303 to `/?error=...#whitelist`, re-renders the landing with styles, preserves entered values, shows a Spanish field-level error with `role=alert`, moves focus to the first error, and stores nothing

#### Scenario: Duplicate submission does not duplicate
- **WHEN** a visitor double-clicks, refreshes, or retries with the same `__llave`
- **THEN** the system creates no second row and redirects to the confirmation state

#### Scenario: Error page keeps styles
- **WHEN** a visitor submits an invalid form from Safari, Chrome, or Firefox
- **THEN** the system shows the full styled landing with the error, never bare HTML

### Requirement: SQLite persistence of requests
The system SHALL persist every accepted request in SQLite with all submitted fields plus submission timestamp and client IP, retaining them across restarts.

#### Scenario: Request survives restart
- **WHEN** the website restarts after accepted submissions
- **THEN** the system retains all stored whitelist requests

### Requirement: Separate local admin folder for review
The system SHALL provide the admin review surface as a separate local `admin/` folder (distinct routes from the public site) that reads the same SQLite database and shows pending requests with full reviewer context (IP, region, origin, names, email, phone, message, timestamp) and approve/reject actions matching the reference `admin.html` table. Decided rows SHALL also expose the apply outcome, its detail, the manual command and retry/reopen actions.

#### Scenario: Moderator reviews and approves
- **WHEN** an authenticated moderator opens the admin area and approves a pending request with a note
- **THEN** the system marks it approved with timestamp and note so it no longer appears as pending

#### Scenario: Failed apply stays visible with recovery
- **WHEN** an approval reaches the game layer and the apply fails
- **THEN** the decided row shows the error state, the detail, the manual command and a working retry action

#### Scenario: Unauthorized admin access denied
- **WHEN** an unauthenticated visitor opens any admin route
- **THEN** the system denies access without revealing any request data

### Requirement: Approval attempts the game apply
The system SHALL attempt the in-game whitelist apply on every approval via the host applier and record state, detail, targets and timestamp; rejection SHALL NOT call the game.

#### Scenario: Approval calls the applier
- **WHEN** a moderator approves a pending request
- **THEN** the system sends the resolved instance targets to the applier and stores the returned state and detail on the request

#### Scenario: Rejection never touches the game
- **WHEN** a moderator rejects a pending request
- **THEN** the system updates only the SQLite status and makes no call to any game server
