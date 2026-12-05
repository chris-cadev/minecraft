# Tasks

## 1. Resolve and fetch pipeline

- [x] 1.1 Inspect SimpleTP 2.0.0 for a built-in `/back` (commands/perms in jar or docs) and record the outcome in design Open Questions — verify: design states either the SimpleTP node to grant or that a micro back plugin is required.
- [x] 1.2 Inspect for reusable `/spawn` (SimpleTP commands, `server_waypoint` destinations, `commands.yml` aliases) and record the reuse path in design D5 — verify: design names the alias target (no new jar) or the fallback spawn pick if none exists.
- [x] 1.3 Add three version pins to `.env.example` plus mirror keys into `.env` (`latest` noted where supported) — verify: `grep '_VERSION=' .env.example` shows the three new keys and a fetch run fails fast naming any missing key (`set -u`).
- [x] 1.4 Add the three slug:VAR pairs to `GAMEPLAY_PLUGIN_PAIRS` in `deploy.sh` (death-chest slug, back slug only if D3 needs a jar, sort slug; `/spawn` adds no pair when D5 is alias) — verify: `bash -n server/scripts/deploy.sh` passes and `grep GAMEPLAY_PLUGIN_PAIRS server/scripts/deploy.sh` lists the new pairs.
- [x] 1.5 Freeze pins: resolve each slug once via `modrinth_resolve` and write concrete versions back into `.env.example` — verify: `bash server/scripts/deploy.sh --fetch-only` downloads three jars + markers and a second run prints "already at" for each (no re-download).

## 2. Deploy and boot health (survival)

- [x] 2.1 Run `mise run deploy` for survival — verify: deploy output shows a fetch/resolve line per new plugin and the remote `plugins/` lists each new jar with its `.version` marker.
- [x] 2.2 Restart and check boot health — verify: `mise run logs` shows each new plugin enabled and `grep -iE 'Error occurred while enabling|failed to enable'` returns nothing.
- [x] 2.3 Handle no-26.3-build fallback: if any pick has no Paper 26.3 build, repin to the fallback slug and redeploy — verify: exactly one jar per capability exists remotely and each appears enabled in logs.

## 3. Permissions setup

- [x] 3.1 Grant death-chest use node(s) to LuckPerms `default` group — verify: `lp group default permission info` lists the node(s) and a non-op death creates a chest.
- [x] 3.2 Grant `/back` use node to `default` (SimpleTP node when D3 finds it, else the micro plugin's node) and set 15s cooldown + combat block in config — verify: permission info lists the node and `/back` works for a fresh non-op account.
- [x] 3.3 Grant sort use node(s) to `default` — verify: permission info lists the node(s) and `/sort` is accepted for a fresh non-op account.
- [x] 3.4 Grant `/spawn` use node (or alias permission) to `default` per D5 reuse path — verify: permission info lists it and `/spawn` works for a fresh non-op account.

## 4. Config tuning and player docs

- [x] 4.1 Death-chest config on remote: cap 7 with FIFO + warning, XP-levels stored, owner-only, coords message, void/lava safe-spot fallback — verify: remote config keys reflect each and a restart keeps them.
- [x] 4.2 Back config on remote: death-point + last-teleport recording, 15s cooldown message, combat block, safe landing — verify: remote config keys reflect each and both `/back` paths land safe.
- [x] 4.3 Sort config on remote: wheel-click on, `/sort` on, Shift unbound, lock-respect on, GUI button on where available — verify: remote config keys reflect each and both plugins stay enabled after the applying restart.
- [x] 4.4 Spawn alias config on remote: target = survival world spawn / lobby, safe landing on, same coords as `Spawn` waypoint — verify: remote alias/waypoint config shows the same coords and `/spawn` lands safe.
- [x] 4.5 Document death chest + `/back` + `/sort` + `/spawn` in `docs/PLAYER_ACCESS.md` (coords flow, 15s cooldown, wheel vs `/sort`, 7-cap FIFO note, spawn lobby target) and the new pins/table/rollback in `docs/RUNBOOK.md` plus www `/plugins` card — verify: each documented command runs as written, `npm run build` passes, and `/plugins` renders the new cards.

## 5. Java in-game smoke (integration)

- [ ] 5.1 Death flow: die with items + XP, read coords, `/back` to the spot, break the chest — verify: items + XP levels return whole, 8th death frees the oldest with a warning, per spec `death-chest`.
- [ ] 5.2 Back flow: die then `/back`, then `/home` then `/back`, then double-`/back` inside 15s, then `/back` while combat-tagged — verify: death-point and teleport-origin both work, cooldown rejects with time left, combat blocks, unsafe targets land safe, per spec `back-teleport`.
- [ ] 5.3 Sort flow: wheel-click a messy chest, `/sort` a messy inventory, stranger tries a locked chest — verify: wheel and command both compact/order, stranger denied and contents unchanged, per spec `inventory-sort`.
- [ ] 5.4 Spawn flow: `/spawn` from the wild, obstructed lobby point — verify: arrives at lobby/world spawn or nearest safe spot, and matches the `Spawn` waypoint destination, per spec `spawn-lobby`.

## 6. Bedrock parity smoke (integration)

- [ ] 6.1 From a Bedrock client: die then `/back` — verify: returns as on Java per spec `back-teleport`.
- [ ] 6.2 From a Bedrock client: `/sort` with messy inventory and on an open chest, plus GUI button where present — verify: command path sorts in both cases per spec `inventory-sort`; button noted as enhancement.
- [ ] 6.3 From a Bedrock client: view own death chest and coords — verify: chest opens and recovers as on Java per spec `death-chest`.
- [ ] 6.4 From a Bedrock client: `/spawn` to the lobby — verify: arrives as on Java per spec `spawn-lobby`.

## 7. Survival-only verification (integration)

- [x] 7.1 Run `mise run creative:deploy` — verify: the remote creative `plugins/` directory contains zero of the three new jars (spawn adds no jar when alias) while the existing four + seven batch-1 jars state is unchanged (gameplay jars absent, core present).
