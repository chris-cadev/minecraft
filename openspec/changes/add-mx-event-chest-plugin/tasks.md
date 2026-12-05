# Tasks

## 1. Plugin source and local build

- [x] 1.1 Scaffold `server/plugins-src/mx-event-chest/` (sources, legacy `plugin.yml` with native `/reclamo`, `build.sh` using local `javac --release 25` against `io.papermc.paper:paper-api:26.3` from the Papermc repo, stable Bukkit APIs only) — verify: `build.sh` produces the jar with zero warnings.
- [x] 1.2 Implement loot parsing for exactly the configured keys (`id/amount/name/lore/enchants/color/firework_data/banner_data/item_flags` from the 20 kit YAMLs) with fail-closed behavior on unknown keys — verify: parser review maps every key used in `server/plugins/PlayerKits2/kits/*.yml` to a Bukkit `ItemMeta` call, no silent skips.
- [x] 1.3 Implement chest UX (virtual per-player inventory at configured coords, take-consumes-1x, leftovers-to-player on close) + `/reclamo` on the same claim flag + protection listeners (break/hopper/explode/piston deny) — verify: code review traces each spec scenario to a branch; no chat stack traces on any failure path.
- [x] 1.4 Implement claim state (`claims/<uuid>.yml`, check-and-set shared by both paths) + `active.txt` pointer read per claim (empty = refused with message) — verify: state dir is world-safe (no repo coupling) and listed for Backuper coverage in task 3.3.

## 2. Loot and bonus data

- [x] 2.1 Write central `server/plugins/mx-events/bonus.yml` (kit id → consumable-only bonus items, same item schema) — verify: every grande in `calendar.tsv` has a bonus entry, every bonus item is consumable/decorative (no tier upgrade), YAML parses.
- [x] 2.2 Dry-run the loot parser against all 20 kit YAMLs + `bonus.yml` headlessly (parse + build `ItemStack`s, report unknown keys) — verify: 20/20 kits + all bonus entries build with zero unknown-key errors.

## 3. Migration off the PlayerKits event path

- [x] 3.1 Update `server/scripts/mx-event.sh`: open writes `active.txt`, close clears it, drop `playerkits.kit.*` flips (keep `mxevent.*` flips + broadcasts) — verify: `bash -n` passes and a dry read shows the new console lines.
- [x] 3.2 Delete the 20 kit files under `server/plugins/PlayerKits2/kits/`, revert the `commands.yml` `reclamo` alias to Paper default — verify: `git status` shows the deletions and no remaining `kit claim` references in `server/commands.yml`.
- [x] 3.3 Remove the `playerkits-2` pair from `GAMEPLAY_PLUGIN_PAIRS` + pin from `.env.example`/`.env`, add the Backuper state path for the plugin's claims dir — verify: `bash -n deploy.sh` passes, `--fetch-only` no longer fetches playerkits, Backuper config lists the claims path.

## 4. Creative staging

- [x] 4.1 Ship the jar to the creative instance (manual `scp` + creative restart, NOT via the gameplay gate) — verify: boot log shows the plugin enabled with zero errors and `/reclamo` registered.
- [x] 4.2 Confirm creative isolation holds (`GAMEPLAY_PLUGINS=false` excludes the jar from normal syncs) — verify: a `creative:deploy` cycle leaves the staged jar untouched and `mise run creative:deploy` output still lists zero gameplay jars.

## 5. Survival deploy and docs

- [x] 5.1 Deploy to survival (pair/gate entry for the new jar, `mise run deploy` + restart) — verify: remote `plugins/` lists the jar + marker, boot log shows it enabled with zero `failed to enable` lines.
- [x] 5.2 Update `docs/PLAYER_ACCESS.md` (chest-first claiming at `3, 47, 0`), `docs/RUNBOOK.md` (window procedure without alias repoint/restart, new rollback), and the www `/plugins` card — verify: `npm run build` passes and each documented step matches the deployed behavior.

## 6. Live verification (needs a player)

- [ ] 6.1 Chest claim flow in an active window: first open gives base + bonus, second open rejected naming the event, chest unbreakable/unstealable — verify: observed live on survival.
- [ ] 6.2 Shared state: claim via chest then `/reclamo` (and reverse order on another account) — verify: second path rejected both ways, per spec `mx-event-chest`.
- [ ] 6.3 Broadcasts/join silence outside windows + Bedrock parity (`/reclamo` and chest from a Bedrock client) — verify: observed live on survival.

## 7. Next-event query command (added 2026-12-05, user request)

- [x] 7.1 Add native `/proxevento` (current-or-next window with human countdown in America/Tijuana + `lista` variant) reading a versioned `windows.yml`; stage on creative, verify via console, then survival deploy + console verify — verify: `proxevento` and `proxevento lista` output the right event/date/countdown on both instances with zero errors.
- [x] 7.2 Document `/proxevento` in `docs/PLAYER_ACCESS.md` and the www `/plugins` card — verify: `npm run build` passes.
