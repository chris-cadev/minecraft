# Proposal

## Why

Operators currently have no hot path to grant or revoke Minecraft operator privileges (`op`/`deop`) on either instance — `whitelist.sh` only strips op as a side effect of whitelist removal. A direct `op`/`deop` entry point is needed for day-to-day admin (e.g. granting a trusted player temporary op) without hand-typing console commands over SSH.

## What Changes

- New `server/scripts/op.sh` script that sends Paper console `op <player>` / `deop <player>` to the target instance's tmux session over SSH (hot, no restart), instance-aware via `REMOTE_DIR`/`TMUX_SESSION`.
- New mise tasks following the `whitelist` naming pattern (user-confirmed `op:add` / `op:remove` style):
  - `op:add` / `op:remove` (survival)
  - `creative:op:add` / `creative:op:remove` (creative)
- Fail-fast error naming the instance and the start command when the target tmux session is down.
- `--dry-run` support mirroring `whitelist.sh` for safe verification.

## Capabilities

### New Capabilities

- `server-ops`: hot grant/revoke of Minecraft operator privileges per instance via console `op`/`deop` commands, with fail-fast behavior when the instance is down.

### Modified Capabilities

None — `whitelist` requirements are unchanged; the existing whitelist-remove side-effect deop stays as-is.

## Impact

- Affected: `mise.toml` (4 new tasks), new `server/scripts/op.sh` (no changes to `whitelist.sh`, `common.sh`, deploy/start, or www).
- No plugin, config-format, or world-data changes; console-only transport like `whitelist.sh`.
