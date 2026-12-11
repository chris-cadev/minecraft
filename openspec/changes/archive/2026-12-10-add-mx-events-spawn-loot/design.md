# Design

## Context

See proposal.md for motivation. Relevant current state:

- `server/scripts/common.sh` holds `modrinth_resolve <slug> <pin> <mc-version>` (python3 JSON parse, Paper filter, prefix pin, `latest`); `server/scripts/deploy.sh` holds `GAMEPLAY_PLUGIN_PAIRS` + `fetch_modrinth_plugin`, gated by `GAMEPLAY_PLUGINS` (creative tasks set `false` inline), with `--fetch-only` resolve verification.
- Batch 1 waypoints outcome: primary `waypoints` slug had no 26.3 build, fallback `server_waypoint` 4.0.1 installed with teleport-to-waypoint **disabled** by config — so the plaza cannot rely on waypoint teleport alone; `/spawn` must be its own guaranteed path.
- Timezone requirement is `America/Tijuana` (user decision); scheduler configs observed in the wild use per-event `timezone:` keys.
- Constraints: survival-only, Paper 26.3, Java + Bedrock (Geyser/Floodgate) parity, LuckPerms as permission source, no economy, no show layer.

## Goals / Non-Goals

**Goals:**

- One date table drives everything (windows + loot + broadcasts) with no per-date code.
- Every player can claim 1x per event either in person (plaza, +small bonus) or remotely (`/reclamo`), including a D+1 repesca for latecomers.
- `/spawn` reaches the plaza for Java and Bedrock with safe landing.
- Creative stays byte-for-byte unaffected.

**Non-Goals:**

- Show layer (airdrops, bosses, crates competitivos) — explicitly discarded for this change.
- Per-date minigames, economy payouts, custom NPC/dialog UIs.
- Auto-sort or death/back work (separate `add-death-back-sort` change).

## Decisions

### D1: Scheduler = cron-capable pick with per-event timezone

Use a scheduler supporting UNIX cron + `timezone: America/Tijuana` per event (candidates from exploration: Schedulizer `Once/Daily/Repeat/Cron`, SRV-Cron month/day DSL with `between` + `timezone` + `jitter`). One entry per window: open broadcast, periodic reminder (45–60 min), repesca open, close + cleanup broadcast.

- **Why**: SVSchedule only knows daily times (no Feb-14), mEvents is interval-based (no dates), Calendar counts logins (no dates) — all three were rejected in exploration. Cron `0 9 14 2 *` and `every february day 14 at 09:00` both express the Mexican table directly.
- **Fallback**: if neither pick has a 26.3 build at resolve time, repin to whichever does; if none does, host-side cron via tmux console injection (the `sleep.sh` pattern) runs the same broadcast/claim-enable commands with zero jar risk. Boot log gates the pick.
- **Alternative rejected**: hardcoding dates in a custom jar (recompiles every year; the table belongs in config).
- **Resolved 2026-12-05 (MC 26.3, Paper)**: Schedulizer (max 1.21.1), SRV-Cron (max 26.2), cron-scheduler (1.21.11 only) have NO 26.3 build — `modrinth_resolve` fails for each. Repin candidate **`timercommand` 1.0.6** resolves on 26.3 BUT was **rejected on expressiveness**: its only date type `MONTHLY_DAY` fires every month (no month/year filter), so it cannot express "14 feb" or "16–26 dic" without leaking broadcasts year-round. Per this D1's fallback, scheduler = **host-cron on labserv001** (`CRON_TZ=America/Tijuana`): exact cron dates drive one script `server/scripts/mx-event.sh open|remind|repesca|close <event>` that injects console commands via tmux (window broadcasts + LuckPerms `playerkits.kit.<kit>` grant flips for window enforcement). **TimerCommand uninstalled** (pair + pins removed, jars/markers deleted locally and remotely) — zero jar risk, zero dead weight. `/reclamo` = Paper `commands.yml` alias repointed to the active window's kit at open (user decision 2026-12-05; repoint + restart per window, documented in RUNBOOK; `/kit` GUI remains the hot remote path). Join/quit event notices = join-message plugin whose message file the open/close steps rewrite + reload (user decision 2026-12-05).

### D2: Claim = per-player copy, never a shared inventory

The plaza chest (or its backing claim plugin) SHALL vend a per-player copy: two consecutive claims each yield a full set, the chest never empties, second attempt in the same window is rejected. `/reclamo` vends the same base table minus the presencial bonus.

- **Why**: a shared-inventory chest lets the first player empty Muertos for everyone — the exact failure the user feared. Per-player state (one flag per player per event) also gives the D+1 repesca and the join-message filter for free.
- **Bonus rule**: presencial bonus is consumable-only (rockets/food), never a better tier, so remote players are not second-class.
- **Alternative rejected**: single shared chest or `give @a` at 09:00 (misses everyone offline at that minute).
- **Resolved 2026-12-05 (MC 26.3, Paper)**: claim pick is **`playerkits-2` 1.24.4** (`modrinth_resolve playerkits-2 latest 26.3` → `1.24.4 <url>`). It supports 26.3 plus per-kit `One Time` flags (1x per player per event), permission-required kits, cooldowns, GUI claim (`/kit` + `/kit claim <kit>`), and PlaceholderAPI name/lore (year in name/lore). One kit per grande window (one-time); `/reclamo` is a server alias to the current kit's claim (same base loot minus presencial bonus). No new spawn plugin: `/spawn` is already provided by the installed SimpleTP pick (safe teleport + per-command cooldowns).
- **Join/broadcast stack (resolved 2026-12-05)**: **`custom-join-messages` 17.12.0** (26.3, AuthMe wait-for-login, private messages, permission-gated entries, config auto-reload). One `Private/Join` entry per event gated by `mxevent.<kit>`; the host-cron open/close flips that grant, so outside windows no event text is sent. Approximation recorded: the join reminder goes to every joiner during the window (claim-state-conditional text would need custom code); broadcasts share the same shape, consistent with the spec's own broadcast requirement. Presencial bonus = physical chest at the plaza restocked as a manual window-open step (RUNBOOK), not a second kit, so remote claims can never leak it.

### D3: Spawn travel = public waypoint (signpost) + `/spawn` as guaranteed path

Keep the public `Spawn` waypoint as the visible signpost (navigate/bossbar works on Bedrock), but implement `/spawn` as its own alias/command (own permission node granted to `default`) with safe-landing + standard anti-combat handling, because waypoint teleport is disabled by batch-1 config.

- **Why**: waypoints give direction + visibility but not travel in this server's config; the alias is what the proposal promises ("ir con /spawn"). Both point at the same plaza coordinates so they cannot drift apart.
- **Alternative rejected**: re-enabling waypoint teleport globally (reopens the fast-travel the server deliberately turned off).

### D4: Plaza = tiny protected build at world spawn, redecorated per date

A ~7x7 plaza at survival world spawn holds the claim chest + 2–4 decor blocks per date (ofrenda, piñata/árbol, banderas). Vanilla `spawn-protection` + existing lock tooling protects it; decor swaps on open/close broadcasts. No new world, no lobby instance.
- **Cofre del evento fijo en `3, 47, 0`** (decisión 2026-12-05): todo el procedimiento de ventana deposita ahí. Contenido = pilón presencial por grande según tabla del RUNBOOK (consumibles temáticos; el loot 1x lo dan los kits).
- **Why**: survival has no lobby world and creative is a separate instance — a world-spawn plaza is the only social point both Java and Bedrock already reach. Small footprint keeps grief and cleanup bounded.

- **Why**: survival has no lobby world and creative is a separate instance — a world-spawn plaza is the only social point both Java and Bedrock already reach. Small footprint keeps grief and cleanup bounded.
- **Alternative rejected**: separate event world/lobby (new instance, new tunnel port, new deploy scope).

## Risks / Trade-offs

- **No 26.3 build for scheduler or claim pick** → resolve-time repin; host-cron fallback via tmux injection needs no jar at all (D1).
- **Command collisions** (`/spawn`, `/reclamo`) → check against installed set (AuthMe, Geyser, Floodgate, PacketEvents, LuckPerms, SimpleTP, BlockProt, Trading, server_waypoint, VeinMiner, Timberella, death/back/sort picks); alias or namespace at config level if collided.
- **Plaza grief/camping** → spawn-protection + per-player claim (no shared loot to steal) + cleanup on close; smoke covers stranger interaction.
- **Broadcast spam** → reminders only inside windows, only to unclaimed players for join messages; periodic broadcast capped at ~1/hour.
- **Bedrock GUI gaps** → chest open + `/reclamo` + chat are the acceptance paths; any button/hologram is enhancement only.
- **Movable dates drift** (Semana Santa, Carnaval) → table stores the rule + the year's resolved window; a yearly task entry refreshes it before the window opens.
- **bStats defaults** → same stance as batch 1: leave at plugin defaults unless players object.

## Migration Plan

1. Pins + pair entries for scheduler + claim picks; `--fetch-only` proves resolve (or triggers D1 fallback before touching the server).
2. `mise run deploy` (survival): fetch, sync, restart; log grep proves both enabled with zero enable-errors.
3. LuckPerms grants to `default` (claim use, `/reclamo` use, `/spawn` use).
4. Build plaza at spawn in-game (once), set `Spawn` public destination + `/spawn` target to its coordinates; configure one pilot event (e.g. nearest upcoming date) with window + loot + broadcasts + repesca.
5. Java smoke (plaza claim 1x, `/reclamo` 1x, D+1 repesca, `/spawn`, stranger/second-claim denied) + Bedrock smoke (same via Geyser).
6. Fill the full date table, redecorate per date; `creative:deploy` proves zero new jars on creative.
7. Docs (`PLAYER_ACCESS.md` calendar + plaza + `/spawn` + `/reclamo`, `RUNBOOK.md` windows table + rollback, www `/plugins` card).

**Rollback**: remove pair entries + pins, delete the new jars/markers remotely, revoke grants, delete plaza claim config (built blocks can stay as decor or be removed in-game). Player claim flags stay on disk harmlessly.

## Open Questions

- None that change specs or tasks. Exact Modrinth slugs and permission nodes freeze at resolve time (recorded in tasks + RUNBOOK) without altering the behavior contract above.
