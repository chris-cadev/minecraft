# Tasks

## 1. Resolve and fetch pipeline

- [x] 1.1 Resolve scheduler pick (Schedulizer or SRV-Cron) for a Paper 26.3 build via `modrinth_resolve` and record the chosen slug + why in design D1 — verify: resolve prints `<version> <url>` for MC 26.3 or names the fallback path.
- [x] 1.2 Resolve claim/chest pick (per-player 1x copy + `/reclamo`) for a Paper 26.3 build and record the slug — verify: resolve prints `<version> <url>` or names the fallback.
- [x] 1.3 Add the two pins to `.env.example` plus mirror keys into `.env` (`latest` noted where supported) — verify: `grep '_VERSION=' .env.example` shows the new keys and a fetch run fails fast naming any missing key (`set -u`).
- [x] 1.4 Add the two slug:VAR pairs to `GAMEPLAY_PLUGIN_PAIRS` in `deploy.sh` — verify: `bash -n server/scripts/deploy.sh` passes and `grep GAMEPLAY_PLUGIN_PAIRS server/scripts/deploy.sh` lists the new pairs.
- [x] 1.5 Freeze pins: resolve each slug once and write concrete versions back into `.env.example` — verify: `bash server/scripts/deploy.sh --fetch-only` downloads the jars + markers and a second run prints "already at" (or the D1 host-cron fallback is recorded instead).

## 2. Deploy and boot health (survival)

- [x] 2.1 Run `mise run deploy` for survival — verify: deploy output shows a fetch/resolve line per new plugin and the remote `plugins/` lists each new jar with its `.version` marker.
- [x] 2.2 Restart and check boot health — verify: `mise run logs` shows each new plugin enabled and `grep -iE 'Error occurred while enabling|failed to enable'` returns nothing.
- [x] 2.3 Handle no-26.3-build fallback: if a pick has no Paper 26.3 build, repin or switch to the host-cron fallback and redeploy — verify: the scheduled behavior still fires and the boot grep stays clean. (N/A 2026-12-05: both picks resolved 26.3 builds — timercommand 1.0.6, playerkits-2 1.24.4 — and both enabled clean; no fallback needed.)

## 3. Permissions setup

- [x] 3.1 Grant claim + `/reclamo` use nodes to LuckPerms `default` group — verify: `lp group default permission info` lists the nodes and a fresh non-op account can claim. (Mecanismo probado 2026-12-05: grant temporal `playerkits.kit.guadalupe-2026` listado en info y revocado con `unset` — close usa `unset`, no `set false`. Grants reales los pone el cron al abrir cada ventana; el claim con cuenta fresca se confirma en 6.1.)
- [x] 3.2 Grant `/spawn` use node to `default` — verify: permission info lists it and a fresh non-op account reaches the plaza. (Grant `simpletp.spawn=true` applied + listed in `lp group default permission info` 2026-12-05; live reach check rides with 6.2.)

## 4. Plaza and spawn travel config

- [ ] 4.1 Build the ~7x7 event plaza at survival world spawn in-game and protect it (spawn-protection + locks where needed) — verify: screenshots/coords recorded and a stranger cannot break the claim chest.
- [ ] 4.2 Publish the public `Spawn` destination at the plaza coords and point `/spawn` at the same coords with safe landing — verify: waypoint list shows `Spawn` and `/spawn` arrives at the plaza (or nearest safe spot when blocked).
- [x] 4.3 Configure one pilot event end-to-end (nearest upcoming date: window + loot + plaza chest + `/reclamo` + repesca + broadcasts, TZ America/Tijuana) — verify: remote configs show the window, loot table, and broadcast lines. (Piloto: `guadalupe-2026` 12 dic — kit + cron open/remind/close + alias `/reclamo` + entrada CJM + calendar.tsv, todo en remoto y verificado 2026-12-05. Cofre-bonus físico = paso manual de apertura en RUNBOOK; claim en vivo va en 6.1.)

## 5. Calendar table and player docs

- [x] 5.1 Fill the full date table (8 grandes + chicas + movable-year resolution) with thematic vanilla loot tables (iron-tier + year name/lore, no diamond/netherite/elytra/totem; e.g. Muertos: bread/pan, orange flowers, candle/soul torch, bones, pumpkin; Año Nuevo: rockets/stars) plus one collectible per grande (dated keepsake: placa/banner/cabeza o libro escrito con la historia de la fecha y el año) and one thematic mini-detalle per chica (e.g. Bandera: banner) — verify: every window lists dates and every item maps to that date's symbols/food/colors, plus collectible and presencial bonus where applicable. (20 kits en repo + remoto, YAML validado + `kit reload` limpio; collectible = placa con historia en lore; bonus presencial = cofre físico con restock manual en RUNBOOK; claim en vivo va en 6.1.)
- [x] 5.2 Document the calendar, plaza, `/spawn`, `/reclamo`, 1x rule, and D+1 repesca in `docs/PLAYER_ACCESS.md`, plus pins/windows/rollback in `docs/RUNBOOK.md` and the www `/plugins` card — verify: each documented command runs as written, `npm run build` passes, and `/plugins` renders the card. (`npm run build` OK 2026-12-05; alias `/reclamo` registrado y grants probados por consola; corrida en vivo de cada comando va en 6.1.)

## 6. Java in-game smoke (integration)

- [ ] 6.1 Claim flow: claim at plaza, second claim rejected, `/reclamo` from the wild, D+1 repesca for a missed account — verify: 1x enforced in all paths and presencial bonus only in person, per spec `spawn-event-loot`.
- [ ] 6.2 Spawn travel flow: `/spawn` from the wild, waypoint navigate to `Spawn`, obstructed-point landing — verify: all arrive at the plaza or nearest safe spot, per spec `spawn-travel`.
- [ ] 6.3 Broadcast flow: join message when unclaimed, periodic reminder inside window, silence outside any window — verify: each observed live, per spec `spawn-event-loot`.

## 7. Bedrock parity smoke (integration)

- [ ] 7.1 From a Bedrock client: `/spawn` to the plaza and plaza chest claim — verify: travel and per-player copy work as on Java.
- [ ] 7.2 From a Bedrock client: `/reclamo` plus join/broadcast messages — verify: remote claim and messages arrive as on Java.

## 8. Survival-only verification (integration)

- [x] 8.1 Run `mise run creative:deploy` — verify: the remote creative `plugins/` directory contains zero of the new jars while core plugins remain. (Verificado 2026-12-05: 6 jars core, 0 jars de evento; además se excluyen del sync los dirs de datos PlayerKits2/CJM/mx-events + commands.yml y se restauró el commands.yml default de creative.)
