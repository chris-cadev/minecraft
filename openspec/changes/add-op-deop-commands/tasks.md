# Tasks

## 1. op.sh script

- [x] 1.1 Create `server/scripts/op.sh` (`add|remove <player>` + `--dry-run`/`--help`, shell-metachar guard, `require_session` fail-fast, tmux send-keys `op`/`deop` with console-tail output and non-zero exit when the game does not confirm) and verify `bash -n server/scripts/op.sh` passes and `--help`/`--dry-run` print the expected lines without SSH.
- [x] 1.2 Make `op.sh` executable and verify `ls -l server/scripts/op.sh` shows the exec bit and a `--dry-run add <player>` run prints the would-send line for the survival session.

## 2. mise wiring

- [x] 2.1 Add `op:add` / `op:remove` tasks (survival, default env) to `mise.toml` and verify `mise tasks | grep -E '^op:'` lists both with their descriptions.
- [x] 2.2 Add `creative:op:add` / `creative:op:remove` tasks (creative `REMOTE_DIR`/`TMUX_SESSION` overrides) to `mise.toml` and verify `mise tasks | grep -E 'creative:op:'` lists both.
- [x] 2.3 Dry-run every new task (`mise run op:add <player> -- --dry-run`, etc. — confirm arg-forwarding form against existing `whitelist:add` usage) and verify each prints its would-send line for the correct tmux session without touching the server.

## 3. Integration check

- [x] 3.1 Run `openspec validate --change add-op-deop-commands` (and `--strict` if available) and verify it passes with no errors.
