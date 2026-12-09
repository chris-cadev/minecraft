# Spec Delta

## MODIFIED Requirements

### Requirement: Whitelist status and reload

The system SHALL provide tasks to list the current whitelist and to force a re-read of the remote `whitelist.json` owned by Paper (`whitelist reload`) per instance, without any repo-local whitelist file or sync step.

#### Scenario: List shows current entries

- **WHEN** the operator runs the whitelist-list task for an instance
- **THEN** the output reflects the entries Paper currently enforces for that instance

#### Scenario: Edited file takes effect on reload

- **WHEN** the operator edits the remote `whitelist.json` on labserv001 (Paper-owned, no repo file) and runs the whitelist-reload task for that instance
- **THEN** the edited entries are enforced without any restart

## ADDED Requirements

### Requirement: CLI is console-only with no local state

The system SHALL NOT maintain repo-local whitelist files nor sync tasks; `add`/`remove` operate only via Paper console commands against the target instance.

#### Scenario: No sync tasks exist

- **WHEN** the operator lists available mise tasks
- **THEN** no `whitelist:sync` nor `creative:whitelist:sync` task is offered

#### Scenario: No repo whitelist files required

- **WHEN** the operator runs `whitelist:add` or `creative:whitelist:add` with the instance running
- **THEN** the change applies without reading or requiring any file under `server/`
