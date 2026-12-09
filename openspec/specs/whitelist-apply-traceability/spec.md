# whitelist-apply-traceability Specification

## Purpose

Makes every admin whitelist apply observable, reintentable and diagnosable, so an "aprobar" that fails tells staff what happened and how to recover.

## Requirements

### Requirement: Apply outcome is visible and reintentable
The system SHALL persist every admin approve attempt with its outcome (`applied`, `instance-down` or `apply-error`), a human-readable detail, and the manual console equivalent, and SHALL keep the targets so retry works.

#### Scenario: Failed approve shows recovery path
- **WHEN** a moderator approves a request and the game apply fails
- **THEN** the row shows the error state, the detail text, the manual command, and a working retry action

#### Scenario: Targets survive errors
- **WHEN** an apply fails before reaching the game (unknown backend, no destinations)
- **THEN** the system still stores the intended targets so the manual command renders and retry can succeed after the config fix

### Requirement: Repeated approve is idempotent
The system SHALL treat a repeated identical approve or chat curate for an already-decided item as a no-op success (redirect, no state change) instead of a 400 error page.

#### Scenario: Double-click approve does not error
- **WHEN** a moderator submits approve twice for the same pending request
- **THEN** the second submit redirects to the admin list without changing stored state and without showing an error page

#### Scenario: Double-click chat approve does not error
- **WHEN** a moderator submits the same curate action twice for the same chat message
- **THEN** the second submit redirects to the chat panel without changing stored state and without showing an error page

### Requirement: Admin failures are logged without secrets
The system SHALL log every admin decide, retry, reopen and chat curate with request id, nick or sender, outcome and failure reason, never logging tokens, passwords or full bodies.

#### Scenario: Failed approve leaves a server log line
- **WHEN** an approve fails for any reason (validation, CSRF, origin, applier)
- **THEN** the server log contains one line with the action, id, outcome and reason, and no secret material
