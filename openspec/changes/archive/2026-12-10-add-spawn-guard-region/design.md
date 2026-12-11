# Design

## Context

See proposal.md for motivation. Relevant current state:

- `server/scripts/common.sh` holds `modrinth_resolve <slug> <pin> <mc-version>` (python3 JSON parse, filters `game_versions` + `loaders=paper`, prefix pin match, `latest` support).
- `server/scripts/deploy.sh` holds `GAMEPLAY_PLUGIN_PAIRS` (slug:VAR list) + `fetch_modrinth_plugin`, gated by `GAMEPLAY_PLUGINS` (creative tasks set `false` inline); rsync excludes gameplay jars when off; `--fetch-only` verifies pins without touching the server.
- Survival runs Paper 26.3; world spawn is `0, 47, 0`; vanilla `spawn-protection=16` is active (full-height column, bypassed by ops and Creative-gamemode players).
- Constraints: survival-only, Paper 26.3, Java + Bedrock (Geyser/Floodgate) parity, LuckPerms remains sole permission provider (WorldGuard enforces its own membership, no LP nodes), no economy.

## Goals / Non-Goals

**Goals:**

- Extend the existing fetch gate (not a new pipeline) so two more jars are pinned, fetched, marked, and boot-verified like the rest.
- Replace the vanilla column with one cuboid region whose floor is y45, so the plaza build is guarded and the mines underneath stay open.
- Keep creative byte-for-byte unaffected.

**Non-Goals:**

- Player claim systems (GriefDefinery-style self-service claims); this change is one admin region only.
- PvP/entry/teleport flags beyond build-deny; greetings/titles; per-rank region sizes.

## Decisions

### D1: Reuse the generic Modrinth fetcher, extend the pair list

Add `worldedit:WORLDEDIT_VERSION worldguard:WORLDGUARD_VERSION` to `GAMEPLAY_PLUGIN_PAIRS` and two pins to `.env.example`/`.env`. No `common.sh` change (both are on Modrinth).

- **Why**: same loop, gate, excludes, and `--fetch-only` verification as the previous batches for free.
- **Alternative rejected**: manual jar drops (breaks pin reproducibility and the creative gate).

### D2: WorldGuard + WorldEdit, not a lighter single-purpose plugin

WorldGuard 7.0.21 + WorldEdit 7.4.6 both ship Paper 26.3 builds (verified on Modrinth, Nov/Oct 2026). Single-purpose "spawn protection" plugins have no 26.3 build; GriefPrevention targets player claims, not one admin cuboid.

- **Why**: only pair with a supported 26.3 path; WorldEdit is a hard WorldGuard dependency and doubles as the cuboid selection tool at setup, then idles.
- **Runtime weight**: WorldGuard is event-driven; one region costs nothing measurable. WorldEdit does nothing unless invoked.
- **Alternative rejected**: tiny spawn-protect plugin (no 26.3 build → boot-gate failure) and GriefPrevention (wrong model for an admin plaza).

### D3: One cuboid region, floor at y46, entry open

Region `spawn`, cuboid from (-4, 46, -4) to (4, 65, 4) in `minecraft:overworld` (as built in-game around the plaza): `build deny`, `entry allow` (default), no members; ops bypass via server role.

- **Why**: matches the built plaza footprint while leaving y<46 mineable; entry/teleport/respawn untouched.
- **Alternative rejected**: vanilla-only (full column + op/creative bypass — the problem being solved) and a polygonal region (cuboid covers a square plaza exactly).

### D4: Turn vanilla protection off once the region owns it

Set survival `spawn-protection=0` after the region is verified in-game, so there is exactly one enforcement layer.

- **Why**: two overlapping guards disagree at the edges (vanilla is a 33×33 column centered on world spawn; the region is a y-floored cuboid); one owner avoids "which rule denied me?" confusion.
- **Sequencing**: vanilla stays `16` until the region is proven (smoke), then `0` + restart. There is a window with both on — acceptable, both deny.

## Risks / Trade-offs

- **No 26.3 build at fetch time** → repin to the next 26.x build of the same slug only if it still lists Paper support; never swap plugins silently (same D-pattern as prior batches).
- **WG blocks a legit flow** (e.g. event chest at the plaza, `/reclamo` kit, Backuper-independent) → region flags are allowlist-tight: only `build deny` is set; everything else defaults to allow. Smoke covers event-claim-at-plaza.
- **Region file drift on redeploy** → WorldGuard `worlds/` data lives outside the rsync wipe set (same treatment as graves/waypoints data); Backuper gets the region dir added like other state.
- **bStats defaults** → same stance as prior batches: leave at plugin defaults.

## Migration Plan

1. Add pins + two pair entries; `deploy.sh --fetch-only` proves resolve (or triggers D2 fallback before any remote step).
2. `mise run deploy` (survival): fetch, sync, restart; log grep proves WorldGuard + WorldEdit enabled, zero enable-errors.
3. In-game (op): select cuboid with WorldEdit wand, `/rg define spawn`, set `build deny`, verify priority/parents none; confirm world spawn `0, 47, 0` and `/setnewspawn` still target the plaza. As-built: (-4, 46, -4)→(4, 65, 4), 9 × 20 × 9.
4. Java smoke (non-op survival + non-op creative-gamemode + op): break/place denied inside at y≥45, allowed below y45, entry/`/spawn`/respawn normal, event claim at plaza works.
5. Bedrock smoke (non-op): same break/place denial.
6. Set `spawn-protection=0` + restart; re-smoke the edge.
7. `creative:deploy` proves zero new jars on creative; docs (`PLAYER_ACCESS.md`, `RUNBOOK.md`) updated last.

**Rollback**: remove the two pair entries + pins, delete the two jars/markers remotely, delete region `spawn` (`/rg remove spawn`), restore `spawn-protection=16`; world data untouched. Region files stay on disk harmlessly.

## Open Questions

- None that change specs or tasks. The exact WorldGuard `build` flag preset name (`build deny` vs `block-break`/`block-place` pair) resolves at setup against WG 7.0.21 and is recorded in RUNBOOK.
