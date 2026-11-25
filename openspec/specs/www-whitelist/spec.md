# www-whitelist Specification

## Purpose

Whitelist intake and moderation that behaves like the reference form and admin screen but persists to SQLite, so player requests survive restarts and staff can review them in a separate local admin area.

## Requirements

### Requirement: Reference whitelist form behavior
The system SHALL present the reference whitelist form section (nickname, contact, motive fields with floating labels) with Spanish required-field and format validation that preserves entered values and shows a confirmation state on success.

#### Scenario: Valid whitelist submission
- **WHEN** a visitor submits the form with all required fields valid
- **THEN** the system stores the request as pending and shows the reference confirmation state

#### Scenario: Invalid whitelist submission
- **WHEN** a visitor submits the form with a missing required field
- **THEN** the system rejects the submission, preserves entered values, shows a Spanish field-level error, and stores nothing

### Requirement: SQLite persistence of requests
The system SHALL persist every accepted request in SQLite with all submitted fields plus submission timestamp and client IP, retaining them across restarts.

#### Scenario: Request survives restart
- **WHEN** the website restarts after accepted submissions
- **THEN** the system retains all stored whitelist requests

### Requirement: Separate local admin folder for review
The system SHALL provide the admin review surface as a separate local `admin/` folder (distinct routes from the public site) that reads the same SQLite database and shows pending requests with full reviewer context (IP, region, origin, names, email, phone, message, timestamp) and approve/reject actions matching the reference `admin.html` table.

#### Scenario: Moderator reviews and approves
- **WHEN** an authenticated moderator opens the admin area and approves a pending request with a note
- **THEN** the system marks it approved with timestamp and note so it no longer appears as pending

#### Scenario: Unauthorized admin access denied
- **WHEN** an unauthenticated visitor opens any admin route
- **THEN** the system denies access without revealing any request data

### Requirement: No automatic game-server whitelisting
The system SHALL NOT write to any Minecraft server whitelist on approval; approval only changes the request status and the in-game whitelisting stays manual.

#### Scenario: Approval touches only request status
- **WHEN** a moderator approves a request
- **THEN** the system updates only the SQLite status and makes no call to any game server
