# Proposal

## Why

Players on the survival server have asked for the basic SMP quality-of-life set: permissions, homes, TPA, container locks, safe item trading, a 20% sleep rule, and shared map markers. None of it exists today — the server runs only Geyser/Floodgate/AuthMe/PacketEvents — and each pick has been vetted for Paper 26.3 so the whole set can ship as one batch.

## What Changes

- Add seven pinned gameplay plugins to the **survival instance only**, through the existing deploy pattern (pin in `.env` → fetch at deploy → version marker → world-safe rsync):
  - **LuckPerms** — permissions foundation
  - **SimpleTP** — named homes with no limit + `/tpa` between players (covers three wants in one jar)
  - **BlockProt Reloaded** — beginner-friendly GUI locking of chests and doors with per-block friend lists
  - **SimpleTrading** — scam-safe player-to-player `/trade` GUI (both sides confirm)
  - **Waypoints** — named waypoints shareable with everyone, visible in-game via bossbar/beacon/compass (no client mod, works for Bedrock players)
  - **All-in-One VeinMiner & TreeFeller** — Shift+hold ore-vein mining and shovel clearing, with Fortune/Silk/Unbreaking honored, per-block durability, and XP orbs awarded (tree mode disabled — see Timberella)
  - **Timberella** — sneak+axe tree felling with **automatic replanting** (uses the saplings the tree dropped, soil-checked), build-safe and protection-aware
- Configure `players_sleeping_percentage=20` on the survival overworld — the vanilla gamerule (MC 26.x snake_case name), **no sleep plugin**.
- Extend `server/scripts/deploy.sh` + `server/scripts/common.sh` with the new fetch/resolve helpers and add version pins to `.env.example`.
- Verify every plugin enables cleanly on Paper 26.3 at boot; Waypoints is the one pick that lists 26.2 max and must pass a boot test (fallback: ServerWaypoint, confirmed 26.3).
- Out of scope: economy/shops (Vault + shop plugin), a web browser map (BlueMap), and the creative instance — all potential later batches.

## Capabilities

### New Capabilities

- `plugin-curation`: how the gameplay plugin set is version-pinned, fetched at deploy, scoped to survival, and proven healthy at boot.
- `permissions`: LuckPerms as the single permissions provider, with default player access to the gameplay commands and unchanged operator access.
- `homes-teleport`: unlimited named homes and player-to-player teleport requests for all players.
- `container-protection`: command-free GUI locking of containers and doors, with per-block friend sharing and protection against non-friend access.
- `player-trade`: scam-safe player-to-player item trading where nothing moves until both sides confirm.
- `night-skip`: night skips on survival when at least 20% of active players are sleeping, via the vanilla gamerule.
- `waypoints`: player-created named waypoints, shareable with all players and visible in-game without a client mod.
- `chain-harvest`: Shift+hold chain harvesting — axes fell whole trees (with automatic replanting of the felled species), pickaxes mine whole ore veins, with vanilla-faithful drops, enchantments, durability, and experience.

### Modified Capabilities

- None — existing specs (`whitelist`, `whitelist-sqlite`, `www-site`, `www-whitelist`) are unaffected.

## Impact

- `server/scripts/deploy.sh`, `server/scripts/common.sh` — new fetch/resolve helpers following the existing `fetch_authme`-style pattern.
- `.env.example` — seven new version pins (each supporting `latest` where the source allows it).
- `server/plugins/` — seven new jars + `.version` markers (gitignored, not committed).
- Survival world data — the sleep gamerule persists in the world (excluded from rsync, survives deploys); creative world untouched.
- Requires a server restart; the Bedrock path (Geyser/Floodgate) must be re-verified for the new GUI-based plugins.
- No changes to whitelist, login/auth, tunnel, www, or the applier.
