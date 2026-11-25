# Design

## Context

Both instances (survival `minecraft`, creative `minecraft-creative`) run Paper under tmux on labserv001; console access is `tmux send-keys -t <session>` (established in `run.sh`). Paper applies `whitelist add/remove/list/reload` and `whitelist on/off` hot — no restart needed, no plugin exists or is wanted. Tasks must stay instance-scoped via the existing `REMOTE_DIR`/`TMUX_SESSION` + `REMOTE_RUN_ENV` mechanism (see deploy-papermc-labserv001 design §2-3). Player names are not secrets.

## Goals / Non-Goals

**Goals:**
- Same UX on both instances: `whitelist:add/remove/list/reload` + `creative:whitelist:*` twins.
- Instance-down fails fast (never send keys into a missing session).
- Optional file-first flow (`whitelist:sync`) for hand-edited `whitelist.json`.

**Non-Goals:**
- File-watcher auto-reload, ban/op management, Bedrock Gamertag mapping beyond docs.

## Decisions

### 1. No plugin: drive the Paper console over tmux

New `server/scripts/whitelist.sh` takes a subcommand (`add/remove/list/reload/on/off/sync`) and sends the matching `whitelist ...` line via `tmux send-keys` to the instance session, after a `tmux has-session` guard. Rationale: zero maintenance, works on every Paper build, identical to the proven stop flow (`say`+`stop`). Alternative (file-watch plugin): extra build to track per MC version, rejected per user choice.

### 2. Instance twins via existing env convention, not code forks

`mise.toml` gets `whitelist:*` (survival defaults from `.env`) and `creative:whitelist:*` (inline `REMOTE_DIR`/`TMUX_SESSION`/ports, mirroring `creative:*`). One script, two bindings — same pattern as lifecycle tasks.

### 3. `whitelist:sync` = rsync one file + `whitelist reload`

Optional `server/whitelist.<instance>.json` (git-tracked, names are not sensitive) synced to `$REMOTE_DIR/whitelist.json`, then `whitelist reload` sent to console. Paper's file is authoritative at runtime; sync is one-directional (repo → server). Never `--delete` anything; never touch `ops.json`/`banned-*.json`.

## Risks / Trade-offs

- [Console command needs op-level? No — server console bypasses permissions] → No mitigation needed; document that tasks equal console access.
- [Player name typos silently whitelist the wrong name] → Mitigation: `add` echoes `whitelist list` result; docs note exact Java usernames / Xbox Gamertags for Bedrock.
- [Keys sent to wrong tmux session] → Mitigation: session name comes only from instance env; down-instance guard aborts before any send-keys.
- [`whitelist.json` hand-edit with invalid JSON + reload] → Mitigation: `sync` validates JSON locally (`python3 -m json.tool` or `jq`) before pushing; reload failure stays visible in `logs`.

## Migration Plan

1. Land `whitelist.sh` + tasks + docs; no remote state to migrate.
2. Operator: `mise run whitelist:list` (both instances) to confirm current entries, then manage freely. Rollback: delete tasks; server behavior unchanged.

## Open Questions

- None. Bedrock Gamertag exact-match behavior is documented, not decided here.
