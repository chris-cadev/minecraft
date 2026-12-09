# Spec Delta

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: No automatic game-server whitelisting
**Reason**: Approval now attempts the in-game apply through the host applier; keeping a SHALL-NOT contradicts the shipped `decide.ts -> applyAll` path and hides the real failure modes.
**Migration**: Approving attempts the apply and records its outcome; rejecting still touches only SQLite and never calls the game.

## ADDED Requirements

### Requirement: Approval attempts the game apply
The system SHALL attempt the in-game whitelist apply on every approval via the host applier and record state, detail, targets and timestamp; rejection SHALL NOT call the game.

#### Scenario: Approval calls the applier
- **WHEN** a moderator approves a pending request
- **THEN** the system sends the resolved instance targets to the applier and stores the returned state and detail on the request

#### Scenario: Rejection never touches the game
- **WHEN** a moderator rejects a pending request
- **THEN** the system updates only the SQLite status and makes no call to any game server
