# Spec Delta

## Purpose

Whitelist request pipeline where players submit their data through a public form stored in SQLite, and staff review each request in a separate admin panel before manually whitelisting anyone.

## ADDED Requirements

### Requirement: Public whitelist request form
The system SHALL provide a public Spanish form collecting Minecraft username plus contact/identity fields (names, email, phone, region/origin) and validate required fields and formats before accepting.

#### Scenario: Valid submission
- **WHEN** a visitor submits the form with all required fields valid
- **THEN** the system stores the request as pending and shows a Spanish confirmation message

#### Scenario: Invalid submission rejected
- **WHEN** a visitor submits the form with a missing required field or invalid email format
- **THEN** the system rejects the submission, preserves entered values, and shows Spanish field-level errors without storing anything

### Requirement: SQLite persistence with request metadata
The system SHALL persist each accepted request in SQLite including submitted fields plus request metadata (submitted timestamp, client IP) and a review status of pending, approved, or rejected.

#### Scenario: Request stored with metadata
- **WHEN** a valid form is accepted
- **THEN** the system creates one SQLite row containing all fields, the client IP, the submission timestamp, and status pending

#### Scenario: Data survives restart
- **WHEN** the website container restarts
- **THEN** the system retains all previously stored whitelist requests

### Requirement: Separate admin review panel
The system SHALL provide an admin panel separated from the public site that lists pending requests with full details (IP, region, origin, names, email, phone) and lets an authenticated moderator approve or reject each one with an optional note.

#### Scenario: Moderator approves a request
- **WHEN** an authenticated moderator approves a pending request
- **THEN** the system marks it approved with timestamp and reviewer note, and it no longer appears as pending

#### Scenario: Unauthorized admin access denied
- **WHEN** an unauthenticated visitor opens the admin panel
- **THEN** the system denies access without revealing any request data

### Requirement: No automatic Minecraft whitelisting
The system SHALL NOT write to any Minecraft server whitelist automatically; approval only changes the request status and the actual server whitelisting remains a manual admin step.

#### Scenario: Approval does not touch game server
- **WHEN** a moderator approves a request
- **THEN** the system updates only the SQLite status and makes no network call to any Minecraft server
