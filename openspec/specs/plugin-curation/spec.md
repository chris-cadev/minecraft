# plugin-curation Specification

## Purpose

Keeps the gameplay plugin set reproducible and scoped: every plugin version-pinned in env, fetched by the deploy pipeline with a version marker, delivered to the survival instance only, and verified to boot on the server's Paper version.

## Requirements

### Requirement: Env-pinned plugin fetch

The system SHALL pin each gameplay plugin to an explicit version in `.env` (with `latest` supported where the download source allows it) and fetch the matching jar during deploy, recording a version marker next to each jar.

#### Scenario: First deploy fetches pinned jars

- **WHEN** deploy runs with the gameplay plugin pins set and the jars absent
- **THEN** each plugin jar is downloaded at the pinned version and a `.jar.version` marker is written beside it

#### Scenario: Unchanged pins skip download

- **WHEN** deploy runs again with unchanged pins and matching markers present
- **THEN** no jar is re-downloaded and each plugin reports it is already at the pinned version

### Requirement: Survival-only delivery

Gameplay plugins SHALL be delivered to the survival instance only; a creative deploy SHALL NOT add them to the creative instance's `plugins/` directory.

#### Scenario: Creative instance untouched

- **WHEN** the creative instance is deployed after this change
- **THEN** its `plugins/` directory contains none of the gameplay plugin jars

### Requirement: Player plugin data survives redeploys

Deploy SHALL preserve plugin-generated configuration and player data on the server, so homes, locks, trades, and waypoints survive redeploys and restarts.

#### Scenario: Waypoint data survives redeploy

- **WHEN** a player creates waypoints and deploy runs again
- **THEN** the waypoint data is still present and usable after the restart

### Requirement: Boot health verification

After deploy and restart, every gameplay plugin SHALL be verified as enabled in the server logs; a plugin that fails to load SHALL fail the verification visibly, naming the plugin.

#### Scenario: Incompatible plugin detected

- **WHEN** a gameplay plugin fails to enable on the server's Paper version
- **THEN** log verification fails and names the failing plugin instead of passing silently
