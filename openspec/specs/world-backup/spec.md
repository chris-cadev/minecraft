# world-backup Specification

## Purpose

TBD - created by archiving change add-world-backup. Update Purpose after archive.

## Requirements

### Requirement: Automatic hourly backups on both instances
The system SHALL run an automatic world backup every 60 minutes on both the survival and creative instances without operator intervention.

#### Scenario: Scheduled backup fires hourly
WHEN 60 minutes have elapsed since the last scheduled run AND the instance is online THEN a new backup run starts automatically.

#### Scenario: Backup covers all three dimensions
WHEN a scheduled backup runs on either instance THEN the resulting backup includes `world`, `world_nether`, and `world_the_end` in a consistent state.

### Requirement: Skip backup when nothing changed
The system SHALL skip creating a new backup file when no world or tracked state changed since the last successful backup.

#### Scenario: Idle server produces no new zip
WHEN a scheduled run fires AND no tracked file changed since the last backup THEN no new zip is created and the existing retention set is left untouched.

#### Scenario: Changed world produces a backup
WHEN a scheduled run fires AND any tracked world or state file changed since the last backup THEN a new timestamped zip is created.

### Requirement: Local retention of 24 backups per instance
The system SHALL keep at most the 24 most recent backups as local zips per instance, deleting the oldest automatically.

#### Scenario: Retention enforcement
WHEN a new backup completes AND more than 24 backups exist for that instance THEN the oldest backups are deleted until 24 remain.

#### Scenario: Skipped runs do not evict history
WHEN scheduled runs are skipped for lack of changes THEN no deletion occurs and the existing 24 (or fewer) backups are preserved.

### Requirement: State-only plugin coverage
The system SHALL include plugin state (whitelist, login credentials, permissions data, block protections, waypoints) in backups and SHALL exclude jars, plugin configs, logs, and the backup folder itself.

#### Scenario: Restore recovers player state
WHEN an operator restores a backup THEN player whitelist entries, AuthMe credentials, and block protections return to the backed-up state.

#### Scenario: Configs stay out of the zip
WHEN a backup zip is listed THEN it contains no `*.jar` files, no `logs/`, and no `plugins/Backuper/Backups/` recursion.
