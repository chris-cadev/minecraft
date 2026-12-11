# Proposal

## Why

`sleep:apply` is a manual post-boot step that is easy to forget: after a fresh `start`, a `restart`, a host `@reboot` (which calls `run.sh` directly, bypassing mise), or a world restore from an older backup, the survival overworld silently falls back to the vanilla `players_sleeping_percentage=100` and 1-of-2 sleepers no longer skip the night. Hot plugin state is also scattered across one-off commands (`sleep:apply`, `rtp-range`, manual `graves reload` / `sort reload` / `cjm reload`), with no single safe way to re-apply live config without a full restart.

## What Changes

- Boot path applies the survival sleep gamerule automatically: `run.sh start`/`restart` (remote, host-side, so `mise run start` and cron `@reboot` are both covered) waits for the server `Done` marker and then sets `players_sleeping_percentage=20` on the survival instance only, idempotently with verification.
- New unified hot-apply task `mise run live:apply` (name bikeshed: `plugin:reload` is the user's working title; `live:apply` describes hot re-apply without restart) that re-applies live state without killing the server, as an explicit allowlist — never Paper global `/reload`:
  - `players_sleeping_percentage=20` (gamerule set + query-back verify, reuses `sleep.sh` logic)
  - `simpletp reload` (reuses `rtp-range.sh` reload+verify pattern)
  - `graves reload`, `sort reload` (BetterSort), `cjm reload` (CustomJoinMessages), `whitelist reload`
- `sleep:apply` stays as a thin manual escape hatch (delegates to the same shared step); `rtp-range.sh` stays for range patching but its reload step is shared with `live:apply`.
- Survival-only gating is explicit via env (`SLEEP_PERCENTAGE=20` on survival, empty/unset on creative means skip), replacing the current "no creative variant exists" convention with a check that cannot leak onto creative.
- Docs updated (`docs/RUNBOOK.md`, `docs/PLAYER_ACCESS.md` sleep paragraph stays player-true).

## Capabilities

### New Capabilities

- `live-apply`: unified hot re-apply of live server state (gamerules + per-plugin reloads) without restart, as a verified allowlist; explicitly forbids Paper global `/reload`.

### Modified Capabilities

- `night-skip`: the 20% rule moves from "operator runs `sleep:apply` manually" to "system applies it automatically on every survival boot and exposes it through `live:apply`"; persistence-across-restart requirement becomes an automatic guarantee instead of a manual procedure.

## Impact

- `server/scripts/run.sh` (remote post-boot hook), new `server/scripts/live-apply.sh`, `mise.toml` (new `live:apply` task), `server/scripts/common.sh` (`REMOTE_RUN_ENV` carries the survival-only gate), `server/scripts/sleep.sh` + `rtp-range.sh` (refactor to share steps).
- No new jars, no creative behavior change, no port/secret changes. Boot gains a bounded post-ready wait (poll `Done` + gamerule round-trip).
