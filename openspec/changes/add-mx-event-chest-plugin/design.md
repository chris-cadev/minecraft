# Design

## Context

See proposal.md for motivation. Relevant current state:

- Event stack today (change `add-mx-events-spawn-loot`, 14/21 tasks done): 20 one-time PlayerKits kits (`server/plugins/PlayerKits2/kits/*.yml`), host-cron (`CRON_TZ=America/Tijuana`, 64 lines) driving `server/scripts/mx-event.sh open|remind|close <kit>` via tmux (LuckPerms flips + `say`), `calendar.tsv` texts, Custom Join Messages private entries gated by `mxevent.<kit>`, `/reclamo` = Paper `commands.yml` alias repointed per window + restart.
- Deploy: `GAMEPLAY_PLUGIN_PAIRS` + `modrinth_resolve` in `server/scripts/deploy.sh`, `GAMEPLAY_PLUGINS=false` keeps creative clean; Backuper covers listed state paths.
- Claim chest fixed at `3, 47, 0` (user decision); plaza ~7x7 at survival world spawn (in-game work pending in the other change).
- Toolchain: `javac` 27 available locally; Paper 26.3 API downloadable from the Papermc repo; creative instance (same version) usable as staging.
- Constraints: survival-only, Paper 26.3, Java + Bedrock (Geyser/Floodgate) parity, dates as data (never in code), no economy, no show layer.

## Goals / Non-Goals

**Goals:**

- One jar owns all event claims with one shared per-player-per-event flag.
- Loot and dates stay in versioned files; the plugin adds no per-date code paths.
- Staging on creative before survival; clean boot log gates each stage.

**Non-Goals:**

- Replacing the scheduler (host-cron), join messages, `/spawn`, or the calendar table — all stay as-is.
- GUI pity, kit previews, or admin in-game editors — out of scope for v1.
- Touching PlayerKits for non-event uses — there are none; the jar goes away.

## Decisions

### D1: Custom micro-plugin (no off-the-shelf pick)

No Paper plugin with a 26.3 build does per-player physical chests (LootChest, the only fit, caps at 1.21.11). Installing a version-mismatched jar on production risks boot breakage on every restart.

- **Why custom**: the requirement (chest vends per-player, unbreakable, no refill, shared state with remote claim) is small and stable — a ~300-line plugin with no dependencies.
- **Alternative rejected**: pinning LootChest 2.0.0 past its declared versions (fragile), or keeping PlayerKits + manual bonus restock (violates the user's no-refill requirement).

### D2: Loot contract = existing kit YAMLs + central bonus table

The plugin parses the `items:` map of the existing 20 kit files, supporting exactly the keys already in use: `id`, `amount`, `name`, `lore`, `enchants` (`NAME;level`), `color` (leather RGB int), `firework_data` (rocket effects + power, star effect), `banner_data` (patterns), `item_flags`. Presencial bonus lives in one new `bonus.yml` (kit id → items, same schema).

- **Why**: zero data migration — the 20 reviewed tables stay the single source; unknown keys fail closed (logged, claim refused) rather than silently skipped.
- **Alternative rejected**: duplicating all loot into a plugin-owned format (drift between two tables).

### D3: Active event = pointer file written by cron

`plugins/MxEventChest/active.txt` holds the active kit id (empty = no window). `mx-event.sh open` writes it, `close` clears it. The plugin reads the file on every claim — no reload command, no restart, no LP scanning for routing.

- **Why**: the file is the cheapest always-fresh IPC between host-cron and the plugin; `mxevent.<kit>` LP grants stay solely as the join-message gate (unchanged).
- **Alternative rejected**: deriving the active event from LP grants (indirect, harder to debug) or a plugin command to set it (adds a manual step the cron already covers).

### D4: Claim state = one flag per player per event on disk

`plugins/MxEventChest/claims/<uuid>.yml` lists claimed kit ids. Both chest and `/reclamo` check-and-set the same flag. State dir is world-safe (deploy never deletes remote-only files) and gets added to the Backuper state list.

- **Why**: file-per-player needs no database dependency and survives restarts/restores; a single flag makes double-claim across paths impossible by construction.
- **Alternative rejected**: SQLite/H2 (dependency + backup wiring for a boolean map).

### D5: Chest UX = virtual per-player inventory + hard protection

Opening the physical chest shows a virtual inventory pre-filled with base + bonus items. Taking anything consumes the 1x; on close, leftovers move to the player (overflow drops at feet). Listeners deny break, hopper in/out, explosions, and piston moves at the fixed coords (world + coords from config, defaulting to survival overworld `3, 47, 0`).

- **Why**: mirrors the proven LootChest UX without its version lock; leftovers-to-player means a full inventory never voids loot.
- **Alternative rejected**: writing items into the real chest inventory (shared, stealable — the exact failure being removed).

### D6: Build = javac against paper-api, legacy plugin.yml

Compile with local `javac` (`--release 25`) against the `io.papermc.paper:paper-api:26.3` jar from the Papermc repo; ship a legacy `plugin.yml` (proven on 26.3 by the installed set) with the `/reclamo` command defaulting to all players. Only stable Bukkit APIs (inventories, `ItemMeta`, permissions, files) — no NMS.

- **Why**: no Gradle/Maven bootstrap in the repo; a two-file build script stays reviewable.
- **Alternative rejected**: shading libraries or adopting a build system for a dependency-free plugin.

### D7: Migration replaces the PlayerKits event path

Delete the 20 kit files, drop the `commands.yml` alias (plugin owns `/reclamo` natively — no repoint + restart ever again), remove the `playerkits-2` pair/pin/jar. `mx-event.sh` gains `active.txt` handling and drops `playerkits.kit.*` flips; crontab lines, broadcasts, and join messages are untouched.

- **Why**: one claim system means no cross-path double-claim hole and no dead jars.
- **Rollback**: restore kits + alias + pair from git, delete the new jar/markers remotely, `deploy + restart`; claim flags already granted stay harmless (one-time).

## Risks / Trade-offs

- **No client for testing** → headless verification covers boot log, command registration, and config parse; the claim flows (chest 1x, second-claim rejection, `/reclamo`, Bedrock) are user smoke in the other change's §6–7. Mitigation: fail-closed code (unknown item key or missing active event refuses the claim with a message, never a stack trace to chat).
- **Bukkit component API drift (1.20.5+ `data_components`)** → stick to `ItemMeta` setters used by the installed set's era (display name/lore/enchants/leather color/firework/banner meta); compile against the 26.3 API so drift breaks the build, not production.
- **Claim-state restore gap** → Backuper list gains the claims dir in the same change; verify the path appears in a manual backup listing.
- **Creative staging is a flat world with no players** → proves boot + registration + parse only; behavior proof stays on survival with the user.
- **Fixed coords assumption** → world + coords live in the plugin config (not constants), so a plaza move is a config edit, not a rebuild.

### D8: Next-event query reads a versioned window table

`/proxevento` (native command, no permissions beyond default) answers current-or-next from `plugins/MxEventChest/windows.yml` (`kit: {start, end}` in `YYYY-MM-DD`, America/Tijuana) with labels from the existing `calendar.tsv`. Countdown tiers: today/tomorrow (+hours), days, weeks (+days), months (+days); exhausted calendar fails closed asking for a data update.

- **Why**: players ask "¿cuándo es lo próximo?" in chat; a hardcoded answer rots, and the cron table isn't player-readable.
- **Alternative rejected**: deriving dates from the crontab (host-only file, brittle to parse) or from kit filenames (years without month/day).
- **Maintenance**: the yearly refresh (movable dates) updates `windows.yml` + crontab + kits together (RUNBOOK).

## Open Questions

- None that change specs, approach, or tasks. The exact paper-api version string resolves at build time from the Papermc repo metadata.
