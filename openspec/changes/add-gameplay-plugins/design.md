# Design

## Context

See proposal.md for motivation. The current deploy pipeline (relevant facts only):

- `server/scripts/common.sh` holds `*_resolve` / `*_jar_url` helpers (Geyser API, GitHub releases); `server/scripts/deploy.sh` holds `fetch_*` functions that download to `server/plugins/*.jar` with a `*.jar.version` marker and skip re-download when the marker matches.
- Version pins live in `.env` / `.env.example` (AuthMe style: explicit pin, `latest` supported where the source allows).
- `deploy.sh` is shared by both instances — `creative:*` mise tasks re-invoke it with inline env overrides (`REMOTE_DIR`, `TMUX_SESSION`, ports). rsync excludes worlds, logs, whitelist, AuthMe DBs; it does not use `--delete`.
- Hot console commands already exist (`whitelist.sh` pattern): inject into the instance's tmux session, no restart.
- Server runs Paper 26.3 / Java 25. All seven chosen plugins are published on Modrinth. Compat status: LuckPerms ✅, BlockProt Reloaded ✅ (1.21.7–26.3), SimpleTP ✅ (26.3 tag), SimpleTrading ✅ (26.3), Waypoints ⚠️ (lists 26.2 max), All-in-One VeinMiner ✅ (26.3, updated Nov 2026), Timberella ✅ (2.0.0 paper-only build for 26.3).
- Players join via Java and Bedrock (Geyser/Floodgate). All picks are chest-GUI / bossbar / actionbar / beacon based, which Geyser translates.

## Goals / Non-Goals

**Goals:**

- Extend the existing deploy pattern (not bypass it) so the seven plugins are pinned, fetched, version-marked, and verified like the current four.
- Keep the creative instance byte-for-byte unaffected by this change.
- Ship the sleep rule without adding a plugin.
- Guarantee every spec in this change passes on Paper 26.3, including the waypoints fallback path.

**Non-Goals:**

- Economy, shops, or Vault; a web map (BlueMap); creative-instance rollout — later batches (see proposal).
- Per-rank home limits or permission groups beyond the default grant (LuckPerms makes this trivial later; not needed now).
- Config translation/localization tuning; plugin UI theming.

## Decisions

### D1: One generic Modrinth fetcher instead of a bespoke fetch function per plugin

Add a single `modrinth_resolve <slug> <pin> <mc-version>` helper in `common.sh` (queries `https://api.modrinth.com/v2/project/<slug>/version`, filters `game_versions` containing `MC_VERSION` and `loaders` containing `paper`, matches `version_number` by prefix against the pin, or takes the newest match for `latest`) plus a compact loop in `deploy.sh` over a slug/pin list.

- **Why**: all six plugins are on Modrinth; a bespoke `fetch_*` function per plugin (the AuthMe style) would add dozens of lines of near-identical code and a different URL scheme per plugin to maintain.
- **JSON parsing**: use `python3 -c` for parsing — `python3` is already a hard local dependency (`applier.py`), whereas grep-parsing Modrinth's multi-object array responses is fragile.
- **Alternatives rejected**: grep/cut parsing (breaks on response shape changes); static GitHub release URLs (most plugins don't ship predictable URLs; Modrinth covers them all).

### D2: Survival-only delivery via a `GAMEPLAY_PLUGINS` gate

`deploy.sh` runs the gameplay fetch block and adds rsync `--exclude`s for the six gameplay jars only when `GAMEPLAY_PLUGINS` is enabled; default is enabled (survival is the default target), and the `creative:*` mise task definitions set `GAMEPLAY_PLUGINS=false` inline — the same inline-env-wins pattern the creative tasks already use.

- **Why**: `creative:deploy` runs the very same `deploy.sh`; without a gate it would fetch and sync the gameplay jars into creative, violating the survival-only scope.
- **Alternatives rejected**: a separate `deploy-gameplay.sh` (duplicates rsync/SSH logic); always-sync (breaks spec `plugin-curation / Survival-only delivery`).

### D3: Sleep gamerule via an idempotent, instance-scoped console task

A small `sleep:apply` mise task sends `gamerule players_sleeping_percentage 20` to the **survival** tmux console, reusing the `whitelist.sh` console-injection pattern. (MC 26.x renamed gamerules to snake_case — the old `playersSleepingPercentage` name no longer parses; discovered during implementation.) Run once during rollout; the world stores the gamerule, and deploy never touches worlds, so it persists across restarts and redeploys. The task is idempotent and can be re-run after a world restore from backup.

- **Why not in deploy.sh**: deploy runs for creative too — a gamerule assert inside deploy would need its own gating and adds a runtime dependency (server must be up) to a task that currently works with the server stopped. The task-based approach is inherently survival-scoped and matches how whitelist hot-commands already work.
- **Why not a plugin**: user decision — vanilla gamerule covers the requirement with zero jars (see proposal).

### D4: Unlimited homes via a LuckPerms grant, not a config cap edit

Install LuckPerms first, then grant `simpletp.homes.unlimited` to the `default` group (`lp group default permission set simpletp.homes.unlimited true`).

- **Why**: SimpleTP's home limits are permission-driven; granting the node keeps the limit machinery intact so per-rank caps (`simpletp.homes.<n>`) can be introduced later without a config migration. It also makes the `permissions` capability the single source of truth, as its spec requires.
- **Alternative rejected**: editing a config max — SimpleTP has no "unlimited by config" default that applies to everyone without a permission.

### D5: Waypoints primary pick + tested fallback

Primary: `waypoints` (Modrinth slug) — GUI, `setPublic`, bossbar/beacon/compass indicators, server-side only. Fallback: `server_waypoint` (confirmed 26.3) — satisfies the same spec via bossbar/actionbar/floating-label/compass navigation, at the cost of no in-world beacon beam without a client mod. The boot test (spec `waypoints / Waypoint plugin runs on the server's Paper version`) decides; the fetch list is written so exactly one of the two is installed.

- **Outcome (implementation)**: the primary had **no 26.3 build at all** (Modrinth max: 26.2), so the fallback triggered at *resolve* time — before any jar could be fetched or boot-tested. The fetch list pins `server_waypoint` 4.0.1, which enabled cleanly on Paper 26.3. The spec's substitution requirement is satisfied; only the trigger point differed from the predicted boot test.
- **Also**: disable teleport-to-waypoint in the primary plugin's config — the ask is "share points and see them", not fast travel; TPA/homes already cover teleporting. Trivially re-enableable later.

### D6: Explicit version pins in `.env.example`, `latest` supported

Pins follow the AuthMe convention: explicit versions in `.env.example` (resolved from Modrinth at implementation time), with `latest` accepted at runtime. Existing `.env` must gain the same keys (task-covered; `set -u` fails fast if missing).

### D7: Chain harvesting — vein mining in one jar, trees in another

Use **All-in-One VeinMiner & TreeFeller** (`all-in-one-veinminer`) for ore-vein mining and shovel clearing, and **Timberella** for tree felling — with `tree-enabled: false` in the all-in-one config so only one plugin owns the axe interaction.

- **Why not one jar for both**: the all-in-one has no replant capability at all (verified: zero replant/sapling references in the published jar), and the requirement to auto-replant felled trees arrived afterwards. Timberella 2.0.0 (paper-only build, 26.3, MIT + source) provides `sneak_mode` (default: only while sneaking — matching the spec) and an optional replant module that replants **only saplings the felled tree actually dropped**, with soil checks and protection-awareness — vanilla-faithful, no conjured items.
- **Why not the alternatives**: `Auto Replant` covers crops only; `BetterVanillaPlaying` does tree+replant but has 145 downloads and a different (non-sneak) interaction; `Topple` has teardown-style falling physics but 76 downloads, ARR license, and no source.
- **Vein side rationale (from D7's original scope)**: the all-in-one matches the requested mining interaction exactly — chain-breaking "activates by default while Sneaking (holding Shift)" — and documents Fortune/Silk Touch/Unbreaking support, per-block durability with low-durability tool protection, and awards XP itself (`popExperience` / `ExperienceOrb.award` verified by inspecting the published jar).
- **Trade-off**: three moving parts instead of one; boot test + in-game smoke gate the split, and re-enabling tree mode in the all-in-one (`tree-enabled: true`) is a one-line rollback of this decision.

## Risks / Trade-offs

- **Waypoints has no published 26.3 build** → mitigated by D5: boot test gates it; `server_waypoint` fallback is confirmed on 26.3 and still meets the indicator spec.
- **Modrinth `version_number` formats vary per project** (e.g. `5.5.91` vs `1.4.0-26.3`) → prefix matching plus a `--dry-run` resolve mode in the fetch helper; pins are verified during implementation before any deploy.
- **Command collisions** (`/trade`, `/waypoints`, `/sethome`) → checked against installed plugins: AuthMe, Geyser, Floodgate, PacketEvents expose none of these. Vanilla's newer `/waypoint` (singular) does not collide with `/waypoints`.
- **First-boot config generation**: plugins create configs on the remote at first start; rsync (no `--delete`) leaves them intact on later deploys, but a repo-side config template added later could shadow remote edits → no templates shipped in this change; configs are tuned in place and documented in tasks.
- **bStats telemetry** (BlockProt Reloaded, SimpleTrading, SimpleTP ship anonymous metrics) → accepted for now, consistent with existing plugins; opt-out is a config flip recorded as an open question.
- **Bedrock GUI edge cases** (BlockProt dialogs, trade GUI) → BlockProt-Reloaded explicitly ships Bedrock forms; both remaining risks are covered by a Bedrock smoke test task rather than assumed.

## Migration Plan

1. Add pins + generic fetcher + `GAMEPLAY_PLUGINS` gate (creative tasks set it false) — no behavior change until jars exist.
2. `mise run deploy` (survival): fetch six jars, sync, resolve Paper jar; restart; verify all plugins enabled in logs (boot health).
3. Waypoints boot test → if it fails, swap to `server_waypoint` (D5) and re-run 2.
4. `sleep:apply` for the gamerule; LuckPerms grant of `simpletp.homes.unlimited` to `default`.
5. Feature smoke on survival (Java): lock chest + friend, `/trade` round-trip, homes + `/tpa`, public waypoint + indicator, 20% sleep with two accounts.
6. Bedrock smoke via Geyser/Floodgate: one GUI flow (chest lock) + one command (`/sethome`).
7. Confirm creative deploy still yields zero gameplay jars.

**Rollback**: remove the fetch block + pins, delete the six jars and markers, `sleep:apply` inverse (`gamerule players_sleeping_percentage 100`), restart. Player data (homes/locks/waypoints) remains on disk harmlessly and is not wiped.

## Open Questions

- ~~bStats anonymous metrics: leave on (default) or opt out in plugin configs?~~ **Resolved during implementation**: leave at plugin defaults (no opt-out edits), consistent with the pre-existing plugins (Geyser, AuthMe). A config flip per plugin remains available if players object.
