# Proposal

## Why

Adding or removing players from the whitelist today means editing `whitelist.json` on labserv001 by hand (or redeploying) with no defined reload step, so operators either restart the server or leave access changes unapplied. Paper already applies whitelist edits hot — the workflow just doesn't expose it.

## What Changes

- New `whitelist` management surface in `mise.toml`: `whitelist:add <player>`, `whitelist:remove <player>`, `whitelist:list`, `whitelist:reload`, plus `creative:whitelist:*` variants for the creative instance — all executing Paper console commands (`whitelist add/remove/list/reload`, `whitelist on/off`) inside the instance's tmux session over SSH, no restart, no plugin.
- Optional file-first flow: `whitelist:sync` pushes a local `server/whitelist.json` (per instance) to the remote and runs `whitelist reload`, so hand-edited files take effect immediately.
- Docs: runbook entries for the new tasks and the "edité el archivo pero no se aplica" case (olvidó `reload`).

## Capabilities

### New Capabilities

- `whitelist`: hot whitelist management for both instances (survival + creative) — console-command tasks, per-instance session targeting, optional file sync + reload, no restarts.

### Modified Capabilities

- None — greenfield; `openspec/specs/` is empty and no existing capability changes behavior.

## Impact

- New code: `server/scripts/whitelist.sh` (console-command sender), new `mise.toml` tasks (`whitelist:*`, `creative:whitelist:*`).
- Remote side effects on `labserv001`: `whitelist.json` updated in each `$REMOTE_DIR` via Paper itself (authoritative), or via `whitelist:sync`; server never restarts.
- No new dependencies, no plugins, no secrets (player names are not sensitive; nothing added to `.env`).
- Out of scope: auto-reload on file change (file watcher plugin), ban/op management, Bedrock Floodgate prefix handling beyond documenting `whitelist add` with Xbox Gamertags.
