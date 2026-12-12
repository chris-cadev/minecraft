# Spec Delta

## MODIFIED Requirements

### Requirement: Versioned Paper jar resolution
The system SHALL resolve the Paper jar from `MC_VERSION` and `PAPER_BUILD` env vars via the PaperMC API, preferring the STABLE channel when `PAPER_BUILD=latest`; builds from other channels SHALL be used only with an explicit numeric `PAPER_BUILD`, and resolution SHALL fail fast with a clear error when the version or build does not exist.

#### Scenario: Env-pinned version download
- **WHEN** `MC_VERSION=1.21.11` and `PAPER_BUILD=latest` are set and provisioning runs
- **THEN** the correct stable Paper jar is downloaded and recorded (version file) without manual URL editing

#### Scenario: Invalid version fails fast
- **WHEN** an unknown `MC_VERSION` is configured
- **THEN** provisioning aborts before starting the server and reports the invalid version

#### Scenario: latest never takes a non-stable build silently
- **WHEN** `PAPER_BUILD=latest` is set and the newest build of `MC_VERSION` is not on the STABLE channel
- **THEN** the system resolves the latest STABLE build instead, and reports which build and channel it used

#### Scenario: No STABLE build yet blocks latest
- **WHEN** `MC_VERSION` has no STABLE builds yet and `PAPER_BUILD=latest` is set
- **THEN** provisioning fails fast naming the channel situation and telling the operator to pin an explicit numeric build to opt into a non-stable channel
