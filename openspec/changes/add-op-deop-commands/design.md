# Design

## Context

`whitelist.sh` is the established pattern for hot console management: a bash script that validates args, guards the tmux session via `require_session`, and sends Paper console lines with `tmux send-keys` over SSH (`ssh_remote` from `common.sh`). `mise.toml` wires one task per operation per instance, with `REMOTE_DIR`/`TMUX_SESSION` overrides selecting survival vs creative. `op.sh` follows this exact shape. See proposal.md for motivation and `specs/server-ops/spec.md` for required behavior.

## Goals / Non-Goals

**Goals:**

- Hot `op` / `deop` on both instances with the same UX as `whitelist:*` (fail-fast when down, `--dry-run`, console-tail output).
- Zero changes to `whitelist.sh`, `common.sh`, deploy/start, or www.

**Non-Goals:**

- No `op list` task (Paper console has no `oplist` that prints usefully; `ops.json` can be inspected via SSH if needed) — only `add`/`remove` as requested.
- No RCON/applier-panel wiring; tmux transport only, like `whitelist.sh`.
- No changes to the whitelist-remove side-effect deop in `whitelist.sh`.

## Decisions

- **New `server/scripts/op.sh` instead of extending `whitelist.sh`** (user-confirmed): `whitelist.sh` (433 lines) is built around the vanilla/Floodgate dual-list problem (`whitelist` vs `fwhitelist`, `--bedrock`/`--java` flags, offline-UUID fixups). `op`/`deop` operate on a single operator list with no dual-list branching, so a small focused script stays readable. Alternative (add `op`/`deop` subcommands to `whitelist.sh`) was rejected as it would tangle two unrelated name-resolution models.
- **Task names `op:add` / `op:remove` + `creative:op:add` / `creative:op:remove`** (user-confirmed): mirrors `whitelist:add`/`whitelist:remove` so both instances and both privilege directions are symmetric and discoverable via `mise tasks`.
- **Pass the player name through to the console with shell-metachar validation only** (same `check_player` guard as `whitelist.sh`, spaces quoted): unlike whitelist there is no vanilla-vs-Floodgate command choice — `op`/`deop` act on the server's known player records. When the console does not confirm (unknown player), fail with the console tail shown, mirroring `whitelist.sh`'s "game did not confirm" path.
- **Same `require_session` fail-fast**: names the instance directory and points at `mise run start` / `creative:start`, satisfying the safe-failure requirement with zero new machinery.

## Risks / Trade-offs

- [Risk] `op <name>` for a player who never joined may not resolve (Paper needs a known UUID) → Mitigation: surface the console reply tail and exit non-zero when unconfirmed, so the operator sees what happened instead of a silent success.
- [Risk] Bedrock (Floodgate `.Name`) vs Java name spelling must match the joined identity → Mitigation: pass the name through verbatim and rely on the console confirmation check; document in task descriptions that Bedrock names need their in-game spelling.
- [Risk] Duplicating ~60 lines of tmux/SSH boilerplate from `whitelist.sh` → Mitigation: accepted; the shared parts already live in `common.sh`, and the remaining duplication keeps `op.sh` independently readable like the other per-concern scripts (`sleep.sh`, `rcon-config.sh`).
