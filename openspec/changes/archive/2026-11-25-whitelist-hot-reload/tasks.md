# Tasks

## 1. Console-command sender

- [x] 1.1 Implement `server/scripts/whitelist.sh` (`add/remove/list/reload/on/off` + `sync`) sending `whitelist ...` via `tmux send-keys -t $TMUX_SESSION` after a `has-session` guard (fail fast naming the instance + start task when down) and verify `--help`/dry-run prints the exact console line without touching tmux.
- [x] 1.2 Add JSON validation to `sync` (reject invalid `whitelist.json` locally before push) and verify a broken file aborts with the parse error and nothing is synced.

## 2. Mise task surface (both instances)

- [x] 2.1 Add `whitelist:add/remove/list/reload/on/off/sync` tasks (survival defaults) and `creative:whitelist:*` twins (inline instance env, mirroring `creative:*`) and verify `mise tasks` lists all fourteen and each task fails naming the player/instance on bad input.
- [x] 2.2 Document the tasks in README + runbook (exact usernames/Gamertags note, "editó el archivo y no se aplica → corra reload" case) and verify every documented command runs as written.

## 3. Live verification on labserv001

- [x] 3.1 On survival: add a test name, confirm via `whitelist:list` output and `logs`, remove it, confirm gone — all with the same Java PID (no restart) — and verify instance isolation (creative list unchanged).
- [x] 3.2 On creative: repeat add/list/remove via `creative:whitelist:*`, verify file-sync flow (`whitelist:sync` + hand-edit + `reload` takes effect), and verify the down-instance guard by running against a stopped session name.
