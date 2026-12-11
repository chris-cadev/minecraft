# Tasks

## 1. Plugin fetch pipeline

- [x] 1.1 Add five version pins to `.env.example` (`LUCKPERMS_VERSION`, `SIMPLETP_VERSION`, `BLOCKPROT_VERSION`, `SIMPLETRADING_VERSION`, `WAYPOINTS_VERSION`, `latest` noted as supported) and mirror the keys into `.env` — verify: `grep '_VERSION=' .env.example` shows the five new keys and a fetch run fails fast naming any missing key.
- [x] 1.2 Implement `modrinth_resolve <slug> <pin> <mc-version>` in `server/scripts/common.sh` (python3 JSON parse, filter `game_versions`/`loaders=paper`, prefix pin match, `latest` support, non-zero exit with clear error on unknown slug) — verify: sourcing `common.sh` and resolving `luckperms`, `simpletp`, `blockprot-reloaded`, `simpletrading`, `waypoints` each prints `<version> <url>`, and an unknown slug exits non-zero.
- [x] 1.3 Add the gameplay fetch loop to `deploy.sh` gated by `GAMEPLAY_PLUGINS` (default on; when off, skip fetches and add rsync `--exclude`s for the five jars) plus a `--fetch-only` flag that stops before rsync — verify: `bash server/scripts/deploy.sh --fetch-only` leaves five jars + five `.version` markers in `server/plugins/`, while `GAMEPLAY_PLUGINS=false bash server/scripts/deploy.sh --fetch-only` downloads nothing and prints the skip.
- [x] 1.4 Freeze exact pins: resolve each slug's `latest` once and write the concrete versions back into `.env.example` — verify: a second `--fetch-only` run prints "already at <version>" for all five (no re-download).
- [x] 1.5 Document the new pins, `GAMEPLAY_PLUGINS`, `--fetch-only`, and the jar-removal rollback in `docs/RUNBOOK.md` — verify: each documented command runs as written.
- [x] 1.6 Add the `VEINMINER_VERSION` pin (`.env.example` + `.env`) and the `all-in-one-veinminer:VEINMINER_VERSION` fetch pair, then fetch and freeze — verify: `bash server/scripts/deploy.sh --fetch-only` downloads `all-in-one-veinminer.jar` + marker and a second run prints "already at" (design D7).
- [x] 1.7 Add the `TIMBERELLA_VERSION=2.0.0` pin (`.env.example` + `.env`) and the `timberella:TIMBERELLA_VERSION` fetch pair, then fetch — verify: `--fetch-only` downloads `timberella.jar` + marker and a second run prints "already at" (design D7/D8 tree split).

## 2. Deploy and boot health (survival)

- [x] 2.1 Run `mise run deploy` for survival — verify: deploy output shows a fetch/resolve line for each of the five plugins and the remote `plugins/` directory lists all five jars with their `.version` markers.
- [x] 2.2 Restart and check boot health — verify: `mise run logs` shows each plugin name loading and `grep -iE 'Error occurred while enabling|failed to enable'` returns nothing.
- [x] 2.3 Waypoints 26.3 boot test with fallback: if the primary waypoint plugin fails to enable, switch its pin to `server_waypoint` and redeploy — verify: exactly one waypoint plugin jar exists remotely and it appears enabled in the logs (spec `waypoints` boot requirement).
- [x] 2.4 Deploy + restart for the chain-harvest plugin — verify: remote `plugins/` lists `all-in-one-veinminer.jar` + marker, `mise run logs` shows it enabled, and the enable-error grep stays empty.
- [x] 2.5 Deploy + restart for Timberella — verify: remote `plugins/` lists `timberella.jar` + marker, logs show Timberella enabled with its felling/replant modules active, and the enable-error grep stays empty.

## 3. Permissions setup

- [x] 3.1 Confirm LuckPerms is the sole permissions provider and its `default` group exists — verify: console `plugins` shows LuckPerms enabled with no second permissions plugin, and `lp group default info` returns the group.
- [x] 3.2 Grant `simpletp.homes.unlimited` to the `default` group — verify: `lp group default permission info` lists the node (non-op usability confirmed in 6.3).

## 4. Sleep rule (night-skip)

- [x] 4.1 Add a `sleep:apply` mise task + script that injects `gamerule players_sleeping_percentage 20` into the **survival** tmux console (idempotent, reusing the `whitelist.sh` console pattern; MC 26.x snake_case gamerule name) — verify: running the task then querying `gamerule players_sleeping_percentage` on the survival console returns `20`.
- [x] 4.2 Confirm persistence — verify: after `mise run restart`, the console query still returns `20`.
- [x] 4.3 Confirm creative is unaffected — verify: the script targets only the survival `TMUX_SESSION` (grep) and, if creative is running, its gamerule query returns the vanilla default.
- [x] 4.4 Document `sleep:apply` and the inverse gamerule (`100`) rollback in `docs/RUNBOOK.md` — verify: each documented command runs as written.

## 5. Config tuning and player docs

- [x] 5.1 SimpleTP first-boot config on the remote: TPA clickable accept/deny buttons enabled, defaults kept for warmup/cooldown, homes unlimited via the 3.2 grant — verify: remote config exists with the expected keys and the LuckPerms grant is present.
- [x] 5.2 BlockProt Reloaded config: containers and doors lockable, per-block friend lists on, admin unlock available to ops — verify: remote config keys reflect these.
- [x] 5.3 SimpleTrading config: both-sides confirm on, default trade range kept — verify: remote config keys reflect these.
- [x] 5.4 Waypoints config: public sharing and bossbar/beacon indicators enabled, teleport-to-waypoint disabled — verify: remote config shows teleport disabled and public sharing enabled.
- [x] 5.5 Resolve the design open question: keep bStats telemetry at plugin defaults (no opt-out edits) — verify: design.md Open Questions updated to record the decision.
- [x] 5.6 Document all new player commands (homes, `/tpa`, `/trade`, chest/door locking GUI, waypoints) and the 20% sleep rule in `docs/PLAYER_ACCESS.md` — verify: each documented command responds as written on the server.
- [x] 5.7 Document chain harvesting (Shift+hold axe = tree, Shift+hold pickaxe = vein) in `docs/PLAYER_ACCESS.md`, the RUNBOOK plugin table + rollback glob, and the www `/plugins` page + index teaser — verify: documented commands respond as written, `npm run build` passes, and `/plugins` renders the new card.
- [x] 5.8 Tree/vein split config: set `tree-enabled: false` in the all-in-one config, confirm Timberella's `sneak_mode` is "while sneaking" and its replant module is enabled (saplings from the tree's own drops) — verify: remote config keys reflect the split and both plugins stay enabled after the applying restart/reload.
- [x] 5.9 Document Timberella + auto-replant (tree felling now replants its own species) in `docs/PLAYER_ACCESS.md`, the RUNBOOK plugin table + rollback glob, and the www `/plugins` card + index teaser — verify: `npm run build` passes and `/plugins` renders the replant mention.

## 6. Java in-game smoke (integration)

- [x] 6.1 Container protection flow with two non-op accounts + op: lock a chest, friend opens, stranger denied, hopper extraction blocked, op admin-unlocks — verify: each step observed in-game per spec `container-protection`.
- [x] 6.2 Trade flow: confirm-path swap and cancel/disconnect path — verify: items swap only after both confirms, and all offered items return to owners after cancel/disconnect (spec `player-trade`).
- [x] 6.3 Homes + TPA flow: set more than five homes on the default group, accept and deny a `/tpa`, let one expire — verify: all homes usable without a limit error, only the accepted request teleports (specs `homes-teleport`, `permissions`).
- [x] 6.4 Waypoint flow: create a private waypoint, publish it, view from a second account, follow its indicator — verify: public waypoint visible to the other account and an in-game indicator appears with no client mod (spec `waypoints`).
- [x] 6.5 Sleep threshold: with two players online, one sleeps at night — verify: the night skips to morning at 1/2 players (≥ 20%) (spec `night-skip`).
- [x] 6.6 Non-op command access: a fresh non-op account runs every player-facing gameplay command — verify: all are accepted without operator status (spec `permissions`).
- [x] 6.7 Chain-harvest flow: sneak + axe on a tree and sneak + pickaxe on an ore vein (whole harvest each), no-sneak breaks only one block, Fortune roll + durability loss + XP orbs all present, an oak (or other) tree **replants a sapling of its own species at the trunk base**, and one attempt from a Bedrock client — verify: each step observed in-game per spec `chain-harvest`.

## 7. Bedrock parity smoke (integration)

- [x] 7.1 From a Bedrock client: `/sethome` then `/home` — verify: home saves and teleports as for Java (spec `homes-teleport`).
- [x] 7.2 From a Bedrock client: lock a chest and add a friend through the GUI — verify: lock and friend list behave as for Java (spec `container-protection`).
- [x] 7.3 Bedrock ↔ Java `/trade` round-trip — verify: items arrive on both sides after both confirm (spec `player-trade`).

## 8. Survival-only verification (integration)

- [x] 8.1 Run `mise run creative:deploy` — verify: the remote creative `plugins/` directory contains zero gameplay plugin jars while the existing four remain.
