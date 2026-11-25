# Tasks

## 1. Host DB discovery + write helper

- [x] 1.1 Discover the SQLite host path on labserv001 (inspect compose volume for `DB_PATH`/`/data`), verify `python3 -c "import sqlite3"` works there, and record the pinned default for `WL_DB_PATH`.
- [x] 1.2 Implement the reconcile step in `server/scripts/whitelist.sh` (parameterized UPDATEs for add/remove per spec, `apply_target` in admin shape, `--dry-run` prints the SQL without executing) and verify dry-run output plus a no-match add touching nothing.

## 2. Wire-up, docs, live verification

- [x] 2.1 Wire reconcile into `add`/`remove` after game confirm (DB failure warns without rollback), document the new behavior in README + runbook, and verify `bash -n` + `mise tasks` unchanged surface (no new tasks).
- [x] 2.2 Live on labserv001: create a test request row, CLI-add the nick on survival (row → approved+applied, game confirms), CLI-remove it (row → rejected with CLI note), confirm `/admin` reflects each transition and both game lists stay correct; leave no test rows behind.
