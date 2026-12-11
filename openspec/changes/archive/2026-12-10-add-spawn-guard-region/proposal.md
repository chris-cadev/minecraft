# Proposal

## Why

Vanilla `spawn-protection=16` guards the new plaza (world spawn `0, 47, 0`) as a full-height column: it blocks survival non-ops, but ops and anyone in Creative gamemode bypass it, and it also locks the floors below y45 where mining should stay allowed. We need a cuboid guard (surface build only, mines open underneath) that applies evenly regardless of gamemode.

## What Changes

- Add two pinned gameplay plugins to the **survival instance only** through the existing deploy pattern (pin in `.env` → fetch at deploy → version marker → world-safe rsync, `GAMEPLAY_PLUGINS=false` keeps creative clean):
  - **WorldEdit 7.4.6** — required dependency of WorldGuard (stays idle; used at setup to select the cuboid).
  - **WorldGuard 7.0.21** — owns the `spawn` cuboid region.
- Define region `spawn`: cuboid centered on 0,0, ±4 in x/z (blocks -4..4), from y46 to y65 as built in-game around the plaza; entry allowed, building (break/place) denied for non-members; ops bypass.
- Set vanilla `spawn-protection=0` on survival so only WorldGuard owns the guard (no double-handling).
- LuckPerms: no new nodes (WorldGuard enforces its own region membership; ops bypass by server role).
- Out of scope: PvP/entry flags beyond build-deny, claim systems for players (GriefPrevention-style), creative instance.

## Capabilities

### New Capabilities

- `spawn-guard`: admin cuboid region around the survival spawn that denies building for non-members while allowing entry and leaving the underground (below y46) open.

### Modified Capabilities

- None — existing specs (`whitelist`, `whitelist-sqlite`, `www-site`, `www-whitelist`) and the `add-death-back-sort` deltas (`spawn-lobby` safe landing, `death-chest`, `back-teleport`, `inventory-sort`) are unaffected.

## Impact

- `server/scripts/deploy.sh` — two new entries in `GAMEPLAY_PLUGIN_PAIRS` (`worldedit:WORLDEDIT_VERSION worldguard:WORLDGUARD_VERSION`); rsync excludes ride along via the existing gate.
- `.env.example` + `.env` — two new version pins (`latest` supported where source allows); `set -u` fails fast if missing.
- `server/plugins/` — two new jars + `.version` markers (gitignored, not committed).
- Survival world data — region defined in WorldGuard's `worlds/` data (excluded from rsync wipe, survives deploys); creative untouched.
- Requires a server restart; Bedrock (Geyser/Floodgate) unaffected (region flags apply per-player, not per-client).
- Docs: `docs/PLAYER_ACCESS.md` note (plaza is build-protected) + `docs/RUNBOOK.md` pins/table/region-restore + www `/plugins` line if needed.
