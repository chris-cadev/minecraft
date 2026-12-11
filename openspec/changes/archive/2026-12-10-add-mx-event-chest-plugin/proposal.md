# Proposal

## Why

The event loot needs a physical chest anyone can open that empties per player — never stealable, never refilled. No Paper 26.3 plugin does this (LootChest, the only fit, caps at 1.21.11), and the current PlayerKits path forces command/GUI claims plus a manually-restocked bonus chest and a per-window alias repoint with restart.

## What Changes

- Add a micro-plugin **`MxEventChest`** (Paper 26.3, built from versioned source with `javac` + paper-api): the chest at `3, 47, 0` vends a per-player 1x copy of the active event's loot, rejects second claims naming the event, and cannot be broken, hopper-drained, exploded, or piston-moved.
- Native **`/reclamo`** in the plugin sharing the same per-player claim state (no double-claim across chest/remote); chest claim = base loot + small consumable bonus, `/reclamo` = base loot only.
- Loot stays data, not code: the plugin parses the existing 20 PlayerKits kit YAMLs (`items:` with `id/amount/name/lore/enchants/color/firework_data/banner_data`) as the single source, plus a central `bonus.yml` for the presencial bonus. Active event arrives via a pointer file (`active.txt`) written by the existing host-cron open/close; claim state persists per player per event on disk (world-safe, included in backups).
- Retire the PlayerKits event path: delete the 20 kit files, drop the `commands.yml` `reclamo` alias (no more repoint + restart per window), remove the `playerkits-2` pair/pin/jar (nothing else uses it). Host-cron, `calendar.tsv`, join messages, and `/spawn` stay as-is.
- Stage on the creative instance first, then survival.

## Capabilities

### New Capabilities

- `mx-event-chest`: physical per-player 1x claim chest at fixed coords with shared chest/remote claim state, native `/reclamo`, chest protection, and data-driven loot (kit YAMLs + bonus table + active-event pointer).

### Modified Capabilities

- None (event behavior requirements live in the `add-mx-events-spawn-loot` change; this change implements them, it does not alter them).

## Impact

- New versioned source + build script (e.g. `server/plugins-src/mx-event-chest/`); new jar deployed survival-only through the existing `GAMEPLAY_PLUGIN_PAIRS` gate (creative stays clean).
- `server/scripts/mx-event.sh`: open/close writes `active.txt`, drops the `playerkits.kit.*` flips (keeps `mxevent.*` flips for join messages + broadcasts). Installed crontab lines unchanged.
- Backuper state list gains the plugin's claim-state dir (survival + creative parity where applicable).
- Removes: 20 kit YAMLs, `commands.yml` alias, `playerkits-2` pin/pair/jar.
- Docs (`PLAYER_ACCESS.md`, `RUNBOOK.md`) updated at apply time to describe chest-first claiming.
