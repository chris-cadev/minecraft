# www-ops Specification

## Purpose

Reproducible delivery of the website and its sibling services as container images (public site, admin panel, RCON applier) built with docker compose, pushed to the registry:5000 registry via mise, and run on labserv001 with persistent storage.

## Requirements

### Requirement: Docker compose build in www
The system SHALL provide a `Dockerfile` and docker compose definition inside `www/` that builds the website image locally without external secrets.

#### Scenario: Local compose build
- **WHEN** an operator runs the compose build in `www/`
- **THEN** the system produces a runnable website image tagged for `registry:5000`

### Requirement: Mise push to registry:5000
The system SHALL provide mise tasks that build the website image and push it to `registry:5000` using configurable registry variables with documented defaults.

#### Scenario: Push image to registry
- **WHEN** an operator runs the mise publish task with registry reachable
- **THEN** the system pushes the tagged website image (and admin image if separate) to `registry:5000`

#### Scenario: Registry unreachable
- **WHEN** an operator runs the mise publish task and `registry:5000` is unreachable
- **THEN** the system fails with an error naming the registry address and nonzero exit

### Requirement: Run on labserv001 with persistent SQLite
The system SHALL run on `labserv001` via docker compose with the SQLite database on a persistent named volume and server list plus admin credentials supplied via environment.

#### Scenario: First run on labserv001
- **WHEN** an operator starts the compose stack on `labserv001` with required env set
- **THEN** the system serves the public site and admin panel with an initialized empty database when no volume exists yet

#### Scenario: Restart preserves data
- **WHEN** the stack on `labserv001` is restarted or the image updated
- **THEN** the system keeps all whitelist requests stored in the persistent volume
