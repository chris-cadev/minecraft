# Proposal

## Why

Whitelist changes made from the laptop (`mise run whitelist:add/remove`) apply in-game but leave the www SQLite in its old state, so `/admin` shows stale rows (approved players missing, removed players still green) and operators can no longer trust the panel after any CLI action.

## What Changes

- `whitelist.sh add` reconciles SQLite after a successful in-game apply: pending requests matching the nick (case-insensitive) become `approved` + `apply_state='applied'` with the same `apply_target` shape the admin writes; already-approved matches become `applied`. No match → in-game only, operator is told.
- `whitelist.sh remove` reconciles the other way: approved rows matching the nick move to `rejected` with a `Revocado por CLI` note (decided state, audit trail kept; `apply_state` history untouched).
- DB writes run on labserv001 over the existing SSH path (python3 stdlib `sqlite3`, no new dependencies) against the compose shared-volume database (`DB_PATH` convention, exact host path discovered at implementation).
- `list`/`reload`/`on`/`off`/`sync` do not touch the DB (no moderation meaning).

## Capabilities

### New Capabilities

- `whitelist-sqlite`: CLI↔SQLite reconciliation for whitelist add/remove — match rules, state transitions, no-match behavior, and the SSH write path.

### Modified Capabilities

- None — new side-effect contract on its own capability; the console behavior specified by `whitelist-hot-reload` is unchanged.

## Impact

- Code: `server/scripts/whitelist.sh` (+ reconcile step), possibly one small `server/scripts/sqlite-exec` helper if the inline python grows; docs in README/runbook.
- Remote: SQLite rows updated on labserv001; game servers untouched beyond the existing console commands.
- No new secrets, no schema migration (only the existing `requests` columns are written).
- Out of scope: auto-creating requests for unknown nicks, touching `rejected` rows on add, Discord DM, retry queue (admin retry stays the repair path).
