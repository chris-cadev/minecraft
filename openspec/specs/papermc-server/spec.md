# papermc-server Specification

## Purpose

Defines how the PaperMC server process MUST run on labserv001 so it starts reproducibly, survives SSH disconnects, and exposes a usable console.

## Requirements

### Requirement: Env-driven server runtime location

The server runtime SHALL run from the remote directory configured by `REMOTE_DIR` (default `/home/chris/services/minecraft`) and SHALL NOT hardcode host paths in scripts.

#### Scenario: Custom remote directory

- **WHEN** `REMOTE_DIR` is set to a custom path and the run script starts
- **THEN** all server files, jar, and logs resolve under that directory

### Requirement: Versioned Paper jar resolution

The system SHALL resolve the Paper jar from `MC_VERSION` and `PAPER_BUILD` env vars (`latest` supported) via the PaperMC API and SHALL fail fast with a clear error when the version or build does not exist.

#### Scenario: Env-pinned version download

- **WHEN** `MC_VERSION=1.21.11` and `PAPER_BUILD=latest` are set and provisioning runs
- **THEN** the correct stable Paper jar is downloaded and recorded (version file) without manual URL editing

#### Scenario: Invalid version fails fast

- **WHEN** an unknown `MC_VERSION` is configured
- **THEN** provisioning aborts before starting the server and reports the invalid version

### Requirement: Tmux-supervised server process

The server SHALL run inside a named tmux session (`TMUX_SESSION`, default `minecraft`) on labserv001, SHALL be restartable (start/stop/restart), and SHALL survive SSH disconnects with console reattach support.

#### Scenario: Start survives disconnect

- **WHEN** the operator runs start and then closes the SSH connection
- **THEN** the PaperMC process keeps running in the tmux session

#### Scenario: Restart replaces process

- **WHEN** restart is invoked while the server is running
- **THEN** the old Java process stops and a new one starts in the same tmux session name

### Requirement: EULA and first-run gating

The server SHALL NOT bypass Mojang EULA acceptance; first run SHALL create `eula.txt` as `false` and refuse to start until the operator explicitly sets `EULA=true` in env/config.

#### Scenario: First run blocked until EULA accepted

- **WHEN** the server is provisioned fresh without `EULA=true`
- **THEN** startup stops with instructions to accept the EULA and no server socket is opened

### Requirement: Memory and Java flags

The launch SHALL honor `MC_MEMORY_MIN`/`MC_MEMORY_MAX` (e.g. `1G`/`4G`) and require Java 21+, failing with a clear message when Java is missing or too old.

#### Scenario: Memory flags applied

- **WHEN** `MC_MEMORY_MAX=4G` is set and the server starts
- **THEN** the Java process launches with matching `-Xms`/`-Xmx` flags

#### Scenario: Missing Java reported

- **WHEN** labserv001 has no Java 21+ runtime
- **THEN** `run.sh` exits non-zero naming the required Java version
