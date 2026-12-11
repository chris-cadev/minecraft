# Tasks

## 1. Resolve and fetch pipeline

- [x] 1.1 Add two version pins to `.env.example` plus mirror keys into `.env` (`WORLDEDIT_VERSION=7.4.6`, `WORLDGUARD_VERSION=7.0.21`; `latest` noted where supported) — verify: `grep '_VERSION=' .env.example` shows the two new keys and a fetch run fails fast naming any missing key (`set -u`).
- [x] 1.2 Add the two slug:VAR pairs to `GAMEPLAY_PLUGIN_PAIRS` in `deploy.sh` (`worldedit:WORLDEDIT_VERSION worldguard:WORLDGUARD_VERSION`) — verify: `bash -n server/scripts/deploy.sh` passes and `grep GAMEPLAY_PLUGIN_PAIRS server/scripts/deploy.sh` lists the new pairs.
- [x] 1.3 Freeze pins: resolve each slug once via `modrinth_resolve` and write concrete versions back into `.env.example` — verify: `bash server/scripts/deploy.sh --fetch-only` downloads two jars + markers and a second run prints "already at" for each (no re-download).

## 2. Deploy and boot health (survival)

- [x] 2.1 Run `mise run deploy` for survival — verify: deploy output shows a fetch/resolve line per new plugin and the remote `plugins/` lists each new jar with its `.version` marker.
- [x] 2.2 Restart and check boot health — verify: `mise run logs` shows WorldGuard + WorldEdit enabled and `grep -iE 'Error occurred while enabling|failed to enable'` returns nothing.
- [x] 2.3 Handle no-26.3-build fallback: if either pick has no Paper 26.3 build, repin to the fallback slug and redeploy — verify: exactly one jar per capability exists remotely and each appears enabled in logs.

## 3. Region setup (in-game, op)

- [x] 3.1 Select the cuboid with the WorldEdit wand: pos1 `(-4, 46, -4)`, pos2 `(4, 65, 4)` in `minecraft:overworld` — verify: `//size` reports the expected volume (9 × 20 × 9).
- [x] 3.2 Define region `spawn` (`/rg define spawn`) and set `build deny` (or `block-break`/`block-place` deny per WG 7.0.21 flags, recorded in RUNBOOK) with entry allowed and no members — verify: `/rg info spawn` shows the cuboid bounds, owners empty, and the deny flag.
- [x] 3.3 Confirm spawn targeting still points at the plaza (world spawn `0, 47, 0`, SimpleTP `/setnewspawn` there) — verify: `/spawn` from the wild lands on the plaza.

## 4. Java in-game smoke (integration)

- [x] 4.1 Build guard: as non-op survival, try to break and place at y46–65 inside; as non-op creative-gamemode, same; as op, same — verify: every attempt denied with a guard message, per spec `spawn-guard`.
- [x] 4.2 Underground open: mine below y46 inside the x/z square — verify: blocks break normally, per spec `spawn-guard`.
- [x] 4.3 Entry and flows: walk in, `/spawn`, respawn at world spawn, claim the event lot at the plaza — verify: arrival normal, no push-out, claim works, per spec `spawn-guard`.

## 5. Vanilla handoff

- [x] 5.1 Set survival `spawn-protection=0` + restart (vanilla stays `16` until 4.x passes) — verify: remote `server.properties` shows `0` and a reboot keeps it.
- [x] 5.2 Re-smoke the cuboid edge just outside (x/z ±5) — verify: building allowed there under vanilla rules alone, per spec `spawn-guard` single-enforcement.

## 6. Bedrock parity + survival-only (integration)

- [x] 6.1 From a Bedrock client (non-member): try to break a plaza block — verify: denied as on Java per spec `spawn-guard`.
- [x] 6.2 Run `mise run creative:deploy` — verify: the remote creative `plugins/` directory contains zero of the two new jars while core jars state is unchanged (gameplay jars absent, core present).

## 7. Docs and state backup

- [x] 7.1 Add the WorldGuard `worlds/` region dir to Backuper `addDirectoryToBackup` (repo source of truth) + RUNBOOK restore mapping — verify: next backup cycle includes it with no new WARNs on survival.
- [x] 7.2 Document the guard in `docs/PLAYER_ACCESS.md` (plaza is build-protected, mines below y45 open) and the new pins/table/region/rollback in `docs/RUNBOOK.md` — verify: each documented statement matches in-game behavior and the region restore steps are unambiguous.
