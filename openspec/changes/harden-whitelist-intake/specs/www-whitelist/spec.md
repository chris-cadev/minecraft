# Spec Delta

## MODIFIED Requirements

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
