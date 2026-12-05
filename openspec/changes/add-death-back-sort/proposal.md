# Proposal

## Why

Players lose everything on death with no recovery path, have no way back after a teleport or death without re-asking someone, and waste time dragging stacks in inventories and chests (worse on Bedrock mobile, where there is no middle-click). The first gameplay batch (homes, TPA, locks, trade, waypoints, vein/tree, 20% sleep) covers living and meeting up, but not dying, returning, or tidying.

## What Changes

- Add three pinned gameplay plugins + one spawn alias to the **survival instance only**, through the existing deploy pattern (pin in `.env` → fetch at deploy → version marker → world-safe rsync, `GAMEPLAY_PLUGINS=false` keeps creative clean):
  - **Death chest** — on death the drops + XP levels go into a protected chest at (or near) the death spot, permanent until collected, cap 7 per player with FIFO + warning, owner-only, coords messaged, recoverable by breaking or via `/back`.
  - **Back** — `/back` returns to death point or last teleport landing (covers both), free with ~15s cooldown, blocked in combat, safe-landing.
  - **Inventory sort** — wheel-click (middle-click) sorts the open inventory/chest on Java, plus a universal `/sort` command (and GUI button where Geyser translates it) so Bedrock mobile/console players are not left out; respects container locks.
  - **Spawn lobby** — `/spawn` alias to the survival world spawn / lobby point (same destination as the public `Spawn` waypoint where available), safe landing, Bedrock-usable; reuses what is already installed (SimpleTP/waypoint alias or `commands.yml` alias) with no new jar when possible.
- Extend `GAMEPLAY_PLUGIN_PAIRS` in `server/scripts/deploy.sh` with three new slug:VAR pairs and add three version pins to `.env.example` (+ mirror into `.env`); `/spawn` adds no pair when resolved as alias.
- LuckPerms grants for the default group (back use, sort use, death-chest use as each plugin requires — same D4 pattern as `simpletp.homes.unlimited`).
- Verify every plugin enables cleanly on Paper 26.3 at boot (same boot-health gate as batch 1; fallback or repin if a pick has no 26.3 build).
- Out of scope: seasonal/Mexican-calendar events (separate change), economy/shops, web map, creative instance.

## Capabilities

### New Capabilities

- `death-chest`: protected per-player death chests with XP, cap, and recovery.
- `back-teleport`: return to death point or last teleport landing with cooldown.
- `inventory-sort`: one-gesture and command sorting of inventories and chests.
- `spawn-lobby`: `/spawn` alias to survival world spawn / lobby with safe landing.

### Modified Capabilities

- None — existing specs (`whitelist`, `whitelist-sqlite`, `www-site`, `www-whitelist`) are unaffected, as are the batch-1 gameplay specs (separate change directory).

## Impact

- `server/scripts/deploy.sh` — three new entries in `GAMEPLAY_PLUGIN_PAIRS` (+ rsync excludes ride along automatically via the existing gate); `/spawn` rides the existing alias/waypoint path with no new pair when resolved as alias.
- `server/scripts/common.sh` — no change expected (reuse `modrinth_resolve`); only if a pick is not on Modrinth.
- `.env.example` + `.env` — three new version pins (`latest` supported where source allows); `set -u` fails fast if missing.
- `server/plugins/` — three new jars + `.version` markers (gitignored, not committed); `/spawn` adds no jar when alias.
- Survival world data — death chests, back positions persist in plugin data (excluded from rsync wipe, survive deploys); creative untouched. Spawn point set once in-game (`/setspawn` or world spawn) and kept stable across deploys.
- Requires a server restart; Bedrock path (Geyser/Floodgate) re-verified for chest GUI/hologram and sort button.
- Docs: `docs/PLAYER_ACCESS.md` + `docs/RUNBOOK.md` + www `/plugins` card (same pattern as batch 1).
