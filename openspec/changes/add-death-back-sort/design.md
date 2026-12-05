# Design

## Context

See proposal.md for motivation. Relevant current state:

- `server/scripts/common.sh` holds `modrinth_resolve <slug> <pin> <mc-version>` (python3 JSON parse, filters `game_versions` + `loaders=paper`, prefix pin match, `latest` support).
- `server/scripts/deploy.sh` holds `GAMEPLAY_PLUGIN_PAIRS` (slug:VAR list) + `fetch_modrinth_plugin`, gated by `GAMEPLAY_PLUGINS` (creative tasks set `false` inline); rsync excludes gameplay jars when off; `--fetch-only` verifies pins without touching the server.
- Batch 1 (LuckPerms, SimpleTP 2.0.0, BlockProt, SimpleTrading, server_waypoint, VeinMiner, Timberella) proved the pattern on Paper 26.3; `sleep:apply` and LuckPerms-grant patterns exist for post-deploy steps.
- Constraints: survival-only, Paper 26.3, Java + Bedrock (Geyser/Floodgate) parity, LuckPerms as sole permission provider, no economy.

## Goals / Non-Goals

**Goals:**

- Extend the existing fetch gate (not a new pipeline) so three more jars are pinned, fetched, marked, and boot-verified like batch 1, plus one `/spawn` alias with no new jar when reuse resolves.
- Resolve the `/back` question without adding a jar when possible (SimpleTP may already ship it).
- Resolve `/spawn` the same way: reuse SimpleTP / waypoint / `commands.yml` alias when possible; dedicated spawn jar only as fallback.
- Ship sort without breaking Shift-based interactions (VeinMiner sneak, BlockProt sneak-click, vanilla shift-move).
- Keep creative byte-for-byte unaffected.

**Non-Goals:**

- Mexican-calendar events — separate change (user decision).
- Economy, per-rank death-chest limits, sort auto-sort-on-close (manual + wheel only for now).
- Config translation/localization; plugin UI theming.

## Decisions

### D1: Reuse the generic Modrinth fetcher, extend the pair list

Add three `slug:VAR` pairs to `GAMEPLAY_PLUGIN_PAIRS` and three pins to `.env.example`/`.env`. No `common.sh` change unless a pick is not on Modrinth (then add a bespoke resolver like the AuthMe pattern).

- **Why**: batch-1 D1 already solved prefix-match + `latest` + `--dry-run`; three more rows ride the same loop, gate, excludes, and `--fetch-only` verification for free.
- **Alternative rejected**: per-plugin fetch functions (triples the code for no new capability).

### D2: Death-chest pick criteria (resolve-time, not boot-time)

Primary filter at `modrinth_resolve` time: Paper 26.3 build exists, `max-chests-per-player` (or equivalent) configurable to 7, `store-xp: true` (levels, not orbs), owner-only protection, death-coords message, void/lava fallback (safe-spot placement or rescue command).

- **Why**: FIFO-7 + XP-levels + permanent-until-collected are config flags in the AngelChest/Grave family; verifying at resolve time avoids fetching a jar that can never meet spec (same lesson as Waypoints 26.2 → `server_waypoint` fallback in batch 1).
- **Bedrock note**: hologram/beam markers must pass the Bedrock smoke; if the primary's marker is invisible via Geyser, prefer the pick whose marker is actionbar/bossbar/chat (coords message is the guaranteed path).
- **Alternative rejected**: `keepInventory=true` gamerule (kills the whole mechanic and the `/back` loop).

### D3: Back — check SimpleTP first, micro-plugin only if missing

Step 1 of implementation is inspection, not fetching: list SimpleTP 2.0.0's real commands/perms in the jar or docs. If `/back` exists, ship it as a LuckPerms grant (batch-1 D4 pattern: `group default permission set <node> true`) with 15s cooldown configured. Only if absent, fetch a single-purpose back plugin and configure 15s cooldown + combat-block + safe-landing.

- **Why**: zero new jars when the capability is already installed; cooldown/delay config is what prevents the `/tpa`→`/back` taxi loop from replacing TPA travel.
- **Interplay**: `/back` after death targets the death-chest location, so D2's coords message and D3's death-point record must agree (same spot, safe-landed).
- **Alternative rejected**: EssentialsX just for `/back` (heavy, collides with SimpleTP `/home`/`/tpa` ownership).

### D4: Sort — wheel-click primary, `/sort` guaranteed, no Shift binding

Ship the pick with wheel-click (middle-click) as the PC gesture and `/sort` as the universal path; leave Shift unbound (Shift is owned by sneak-mining, BlockProt lock, and vanilla quick-move — see spec). GUI button stays enabled where Geyser translates it, but `/sort` is the acceptance path for Bedrock.

- **Why**: wheel avoids all three Shift collisions by construction; `/sort` is the only gesture that exists on touch/mando.
- **Protection**: pick must check BlockProt-style ownership before sorting a container (deny strangers, allow friends per per-block list).
- **Alternative rejected**: Shift-click sort (breaks VeinMiner/BlockProt/vanilla move) and auto-sort-on-close (fights locks and trade windows; manual only for this batch).

### D5: Spawn lobby — alias first, no new jar when reuse resolves

Step 1 is inspection like D3: check SimpleTP 2.0.0 commands, `server_waypoint` public destinations, and `commands.yml` aliases for an existing `/spawn`. If a reusable path exists, ship `/spawn` as an alias to survival world spawn (same coords as public `Spawn` waypoint where available) with a LuckPerms grant to `default` (batch-1 D4 pattern), safe-landing, and same cooldown/combat handling as other teleports. Only if no reusable path exists, fetch a single-purpose spawn plugin.

- **Why**: user asked "quizás un alias" + "si hay algo reusable usa eso"; no new jar keeps deploy + creative gate untouched and avoids duplicating `add-mx-events-spawn-loot/spawn-travel`.
- **Source of truth**: survival world spawn set once in-game (`/setspawn` or world spawn); alias and waypoint point at the same coords so they cannot drift.
- **Alternative rejected**: dedicated spawn plugin by default (extra jar, extra pin, extra boot surface for a behavior an alias already covers).

## Risks / Trade-offs

- **No 26.3 build for a pick** → resolve-time repin to an alternative slug with the same spec coverage (batch-1 D5 pattern); boot log grep gates it.
- **Command collisions** (`/back`, `/sort`, `/spawn`) → check against installed set (AuthMe, Geyser, Floodgate, PacketEvents, SimpleTP, BlockProt, Trading, Waypoints, VeinMiner, Timberella) + vanilla; rename or alias at config level if collided.
- **Death-chest hologram invisible on Bedrock** → coords + `/back` are the guaranteed recovery (spec), hologram is enhancement.
- **XP dupe on rollback/crash** → levels stored in plugin data (not orbs in world); persistence check after restart is a task gate.
- **Sort vs locked chest / open trade window** → deny sort where the sorter may not move items; smoke covers friend vs stranger.
- **Spawn alias drifts from waypoint** → single coords source (world spawn); smoke checks `/spawn` and `Spawn` waypoint arrive at same plaza/lobby.
- **bStats defaults** → same stance as batch 1: leave at plugin defaults unless players object.

## Migration Plan

1. Add pins + three pair entries; `deploy.sh --fetch-only` proves resolve (or triggers D2/D3 fallback before any remote step). `/spawn` needs no pin/pair when D5 resolves as alias.
2. `mise run deploy` (survival): fetch, sync, restart; log grep proves all three enabled, zero enable-errors.
3. LuckPerms grants for default group (back/sort/death use nodes + `/spawn` use node); SimpleTP-`/back` and D5-`/spawn` checks decide whether any extra jar was even needed.
4. Config tuning in place on remote (7-cap FIFO + XP store; 15s back cooldown + combat block; wheel + `/sort` on, Shift off, lock-respect on; `/spawn` target = world spawn with safe landing).
5. Java smoke (death→chest→`/back`→loot+XP; `/tpa`→`/back`; wheel + `/sort`; stranger-denied; `/spawn` from wild → lobby) + Bedrock smoke (`/back`, `/sort`, `/spawn`, lock visibility).
6. `creative:deploy` proves zero new jars on creative; docs (`PLAYER_ACCESS.md`, `RUNBOOK.md`, www `/plugins`) updated last.

**Rollback**: remove the three pair entries + pins, delete the three jars/markers remotely, revoke grants, remove `/spawn` alias if added; player data stays on disk harmlessly. Inverse gamerule not needed (no gamerule in this change).

## Open Questions

- Resolved 2026-12-05 (tasks 1.1/1.2, SimpleTP 2.0.0 jar inspection):
  - `/back` is built into SimpleTP — no micro back plugin required. Grant
    `simpletp.back` + `simpletp.back.death` to `default`, set
    `commands.back.cooldown: 15` in remote SimpleTP `config.yml` (warmup +
    `teleport.warmup.cancel-on-damage: true` is the combat guard; there is no
    dedicated combat-tag block in SimpleTP). Safe landing already covers
    `back` via `teleport.safe.apply-to`.
  - `/spawn` is built into SimpleTP — no new jar / `commands.yml` alias
    required. Alias target is SimpleTP `spawn` (`simpletp.spawn`,
    `/setnewspawn` set once in-game, `spawn.fallback-to-world-spawn: true`).
  - Death-chest pick: `gravesx` `2026.4.9.3` (Paper 26.3, `time: -1`,
    `max: 7` + `replace-oldest: true`, XP `store-in-grave`, protection,
    void/lava safe placement). Sort pick: `bettersort` `1.4.0` (Paper 26.3,
    `middle_click: true` + double-click PC gesture, `/sort` universal path,
    `sneak_left_click: false`, `sort_on_open: false`, lock/protection
    respect, Geyser Bedrock via `/sort`).
