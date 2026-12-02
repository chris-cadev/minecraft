# Spec Delta

## MODIFIED Requirements

### Requirement: Reference whitelist form behavior
The system SHALL present the reference whitelist form section (nickname, contact, motive fields with floating labels) with Spanish required-field and format validation that preserves entered values and shows a confirmation state on success. The contact field label SHALL read in the present tense as "¿Dónde te contacto?" with help text naming Discord, phone, or email as the channel where the team will reach out.

#### Scenario: Valid whitelist submission
- **WHEN** a visitor submits the form with all required fields valid
- **THEN** the system stores the request as pending and shows the reference confirmation state

#### Scenario: Invalid whitelist submission
- **WHEN** a visitor submits the form with a missing required field
- **THEN** the system rejects the submission, preserves entered values, shows a Spanish field-level error, and stores nothing

#### Scenario: Contact label reads in the present tense
- **WHEN** a visitor reads the contact field before typing
- **THEN** the system shows "¿Dónde te contacto?" with no past-tense "aviso" wording in the label
