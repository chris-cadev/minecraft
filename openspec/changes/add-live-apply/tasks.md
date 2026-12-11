# Tasks

## 1. Discovery spike (read-only, no behavior change)

- [ ] 1.1 Confirm exact console commands and success lines for `graves reload`, `sort reload`, `cjm reload` and the server-ready `Done` marker on Paper 26.3 via tmux `capture-pane` — verify: the four strings are recorded in the change (comment or task note) before any script hardcodes them
- [ ] 1.2 Confirm `SLEEP_PERCENTAGE` plumbing path (`common.sh` `REMOTE_RUN_ENV`, `.env` vs task-inline overrides, creative tasks never set it) — verify: `bash -n` passes on `common.sh` and a table of which tasks set the var exists in the change

## 2. Unified hot-apply script

- [ ] 2.1 Create `server/scripts/live-apply.sh` with `--dry-run` / `--only <step>` and the six allowlisted steps in order (gamerule → simpletp → graves → sort → cjm → whitelist), each with send-keys + capture-pane + newline-stripped grep verify and abort-by-name, never global `/reload` — verify: `live-apply.sh --dry-run` prints all six steps and sends nothing, `bash -n` and shellcheck pass
- [ ] 2.2 Refactor `sleep.sh` into a thin delegate to the shared gamerule step (keeping its CLI and survival-only stance) and point `rtp-range.sh`'s reload tail at the shared simpletp step — verify: `sleep.sh --dry-run` and `rtp-range.sh --dry-run` still print the same intent as before
- [ ] 2.3 Add `[tasks."live:apply"]` to `mise.toml` wiring `bash server/scripts/live-apply.sh` — verify: `mise run live:apply --dry-run` (via task args passthrough) prints steps without touching the server

## 3. Automatic boot hook (survival only)

- [ ] 3.1 Forward the survival-only gate through `common.sh` `REMOTE_RUN_ENV` and document `SLEEP_PERCENTAGE=20` in `.env.example` (survival) with empty-means-skip semantics — verify: dir with gate unset skips, and creative tasks (`creative:*`) provably never export the var
- [ ] 3.2 Extend remote `run.sh` `do_start` with a bounded post-boot step (poll for `Done`, then set + query-verify gamerule when gate is set, loud-but-non-fatal on failure pointing at `live:apply`) covering start, restart, and host `@reboot` — verify: `run.sh start --dry-run` prints the hook intent, `bash -n` passes, and a stopped-session boot never kills the server on hook failure
- [ ] 3.3 Prove creative isolation: boot-path review shows no gamerule or reload is sent when the gate is empty — verify: dry-run with empty gate prints `skip` and sends nothing

## 4. Docs alongside the code

- [ ] 4.1 Update `docs/RUNBOOK.md` (boot auto + `live:apply` as the hot path, `sleep:apply` as escape hatch, rollback note) — verify: each documented command runs as written (`--dry-run` where live)
- [ ] 4.2 Confirm `docs/PLAYER_ACCESS.md` sleep paragraph stays player-true (no player command added) — verify: paragraph reads correctly against the new behavior with no edits needed, or the edit is included

## 5. Live verification on labserv001

- [ ] 5.1 After deploy, `mise run restart` then query `gamerule players_sleeping_percentage` on survival console — verify: console confirms 20 with no manual `sleep:apply`
- [ ] 5.2 Run `mise run live:apply --dry-run` then `mise run live:apply` on survival — verify: all six steps confirm (gamerule query-back 20 + five reload confirmations) and creative gamerule/configs are untouched
