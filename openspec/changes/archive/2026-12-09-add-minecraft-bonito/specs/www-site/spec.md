# Spec Delta

## ADDED Requirements

### Requirement: Current stable announced as 26.3 with bonito cross-link
The system SHALL announce 26.3 as the current stable version wherever the guide names a version, and expose one contextual cross-link to `/bonito` that never blocks entering.

#### Scenario: Version texts show 26.3
- **WHEN** a visitor reads the Tutorial summary, Paso 1, EntradaRapida, Hero or RulesFaq version line
- **THEN** the system names 26.3 as the last stable announced on Discord instead of 1.21

#### Scenario: Bonito link does not interrupt entering
- **WHEN** a visitor follows Tutorial Paso 1 to install and enter
- **THEN** the bonito reference appears as a single optional aside link (e.g. `¿Quieres que se vea bonito?`) and the install-choose-play steps complete without visiting `/bonito`

#### Scenario: Media budget preserved
- **WHEN** the teaser and page are added
- **THEN** no new committed video or image pushes demo media over the 6 MB budget, and the instance `.zip` stays out of the repo
