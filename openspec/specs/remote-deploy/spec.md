# remote-deploy Specification

## Purpose

Defines how this computer deploys and controls the labserv001 Minecraft server over SSH using mise tasks and env variables, with no hardcoded hosts or secrets.

## Requirements

### Requirement: Env-based SSH configuration

Connection settings SHALL come from `.env` (`LABSERV_HOST`, `LABSERV_PORT`, `LABSERV_USER`, `SSH_KEY`, `REMOTE_DIR`) with a committed `.env.example`, and the real `.env` SHALL never be committed.

#### Scenario: Missing host fails with guidance

- **WHEN** `LABSERV_HOST` is unset and a deploy task runs
- **THEN** the task aborts naming the missing variable and pointing at `.env.example`

### Requirement: Mise task surface

The repo SHALL provide `mise.toml` tasks for `deploy`, `provision`, `start`, `stop`, `restart`, `status`, and `logs` that operate on labserv001 over SSH.

#### Scenario: Deploy from clean checkout

- **WHEN** an operator with SSH key access runs the deploy task
- **THEN** the remote dir is created, server files are synced, and the server starts without manual SSH commands

#### Scenario: Status reflects remote truth

- **WHEN** the status task runs
- **THEN** it reports whether the tmux session and Java process are alive on labserv001

### Requirement: Key-based non-interactive SSH

Deploy tasks SHALL use SSH key auth and SHALL NOT require interactive passwords under normal operation; host-key verification behavior SHALL be explicit and documented.

#### Scenario: Passwordless deploy

- **WHEN** a valid `SSH_KEY` is configured and the remote host key is known
- **THEN** `mise run deploy` completes without password prompts

### Requirement: Safe file sync

Sync SHALL copy server payload (run script, configs) without deleting remote world data by default; destructive flags SHALL be explicit and confirmed.

#### Scenario: World data preserved

- **WHEN** deploy runs on a server with an existing world
- **THEN** `world/`, `world_nether/`, and `world_the_end/` remain intact after sync
