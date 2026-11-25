# Design

## Context

See proposal.md (Why). State of the world: `whitelist.sh add/remove` drives Paper over SSH from the laptop; the www/admin SQLite (`requests` table, `node:sqlite`, `DB_PATH` or `/data/whitelist.db`) lives on labserv001's compose shared volume and is written today only by the admin API (`decideRequest` + `setApplyOutcome`). The `whitelist-applier` service contract (`POST /apply`, allowlist, `instances.map`) is untouched by this change.

## Goals / Non-Goals

**Goals:**
- CLI add/remove leaves the exact rows the admin panel reads (`status`, `apply_state`, `apply_target`, `applied_at`, `note`) in the same shape `decide.ts` writes.
- DB failure never rolls back or hides a successful in-game change.

**Non-Goals:**
- New tables/columns (migration-free by construction), new services/endpoints, touching `rejected` rows on add.

## Decisions

### 1. Write path: SSH + python3 stdlib `sqlite3` on the host, after game confirm

`whitelist.sh` runs reconciliation only after the console output confirms success. The write is a small python3 heredoc piped over the existing `ssh_remote` (same BatchMode key), opening the DB at `$WL_DB_PATH`. Until the www plane is deployed there is no DB file on the host at all — in that case `WL_DB_PATH` stays empty and reconciliation logs a skip-note while the in-game change stands (spec: DB failure never breaks the game path). Once www deploys, pin the compose volume host path in `WL_DB_PATH`. Rationale: zero new dependencies (python3 already required by the applier preflight), no credentials (SSH key the operator already holds), no web-plane involvement. Alternative (extend applier with a `/reconcile` endpoint): rejected — applier is localhost-only by design and the CLI is remote; punching a hole reverses the security posture for no gain. Alternative (sqlite3 CLI binary): fallback only if python3 missing, but preflight already guarantees python3.

### 2. Match semantics in SQL, not in bash

One parameterized `UPDATE ... WHERE LOWER(nick)=LOWER(?) AND status IN (...)` per transition, then `SELECT changes()`-equivalent rowcount to report. Rationale: exact, injection-free (player names are attacker-influenced via the web form), single round trip. Case-insensitivity matches Paper's own username handling; Bedrock exact-Gamertag case is preserved in the stored value, only comparison folds.

### 3. `apply_target` mirrors the admin shape

CLI builds `[{"instance":"survival"|"creative","player":nick,"bedrock":false}]` — same JSON the admin stores — so `ManualCmd`, retry, and any future reader keep working. `bedrock:false` is recorded as-is: the CLI cannot know the edition, and the game-side effect is identical.

### 4. Rejected-on-remove keeps history, note carries provenance

Remove sets `status='rejected'`, `note='Revocado por CLI (mise whitelist:remove …)'`, `updated_at` bump; `apply_state`/`applied_at` untouched as the historical fact. Pending rows are never touched by remove (no access existed). Add never touches `rejected` rows (a ban-like state must only change by human review in `/admin`).

## Risks / Trade-offs

- [Host DB path differs from container path] → Mitigation: first task discovers the real host path (inspect compose volume on labserv001); script takes `WL_DB_PATH` with that default, never hardcodes `/data`.
- [Concurrent admin approve + CLI add on same nick] → Mitigation: SQL `WHERE status IN (...)` guards make the second writer a no-op on already-final rows; last-writer-wins on `apply_target` is acceptable (same semantic content).
- [Python missing on host] → Mitigation: preflight check fails fast with install hint before any DB step; game path unaffected.
- [Token/secret confusion] → Mitigation: no new secrets; DB file perms unchanged (script never chmods).

## Migration Plan

1. Land updated `whitelist.sh` + docs; no migration (existing columns only).
2. Operator: run a CLI add/remove on a test nick, confirm `/admin` row transitions, then use freely. Rollback: previous `whitelist.sh` (DB writes are additive and idempotent).

## Open Questions

- Exact host path of the compose SQLite volume — discovery task, not a decision (design works under any path via `WL_DB_PATH`).
