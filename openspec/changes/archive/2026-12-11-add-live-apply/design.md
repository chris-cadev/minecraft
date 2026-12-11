# Design

## Context

See `proposal.md` for why. Current state shaping the how:

- Boot flows through remote `server/scripts/run.sh` `do_start` in all cases: `mise run start` / `restart` (local wrappers over SSH) and host cron `@reboot` (calls `run.sh` directly). Pre-boot file patching (`ensure_instance_identity`, `ensure_localization`) already lives there and runs every boot.
- Live-state commands need a running server: gamerule and per-plugin reloads are tmux console injections (`send-keys` + `sleep N` + `capture-pane -S -12` + grep), proven by `sleep.sh` (gamerule set + query-back, newline-stripped grep) and `rtp-range.sh` (config patch + `simpletp reload` + re-read verify). Both support `--dry-run`.
- tmux targets use exact-session form (`-t "=$TMUX_SESSION:"` for panes); `minecraft` is a prefix of `minecraft-creative`, so the `=` matters.
- Survival-only is currently a convention ("no creative variant exists"). An automatic boot hook needs an explicit gate or creative boots would get the survival gamerule.
- Paper global `/reload` is forbidden (breaks plugins); only per-plugin reloads the plugin itself supports are safe.

## Goals / Non-Goals

**Goals:**

- Every survival boot ends with `players_sleeping_percentage=20` verified, with no manual step, on all three boot paths (start, restart, `@reboot`).
- One hot-apply entry point (`live:apply`) reuses the proven injection+verify pattern for the six allowlisted steps.
- `sleep:apply` and `rtp-range` keep working (thin wrappers / shared steps, no duplicated console logic).

**Non-Goals:**

- No sleep-plugin switch or animation (separate future change; this one keeps the vanilla gamerule).
- No 1-sleeper-always vs 20% semantic change (out of scope; threshold untouched).
- No global reload, no jar additions, no creative behavior change, no port/secret changes.

## Decisions

### D1: Post-boot hook lives in remote `run.sh`, not in local wrappers

`do_start` sends the `java ... paper.jar` line to tmux, then runs a bounded post-boot step: poll `capture-pane` for the server-ready marker (bounded, e.g. 24 x 5s), then set + query-verify the gamerule when the survival gate is set. Covers `mise run start`, `mise run restart`, and cron `@reboot` uniformly.

Alternative (local `start.sh` calls `sleep.sh` after SSH): rejected — misses `@reboot`, adds a second SSH round-trip, and duplicates timing logic in two places.

### D2: Boot-hook failure is loud but non-fatal

Like `ensure_localization` (non-zero returns warning, boot continues), a gamerule failure logs an error and points at `live:apply` / `sleep:apply` but never kills a booted server. Rationale: live-state must not gate liveness; a running server with the wrong gamerule is recoverable, a killed server is an outage.

### D3: Survival-only gate is explicit env, defaulting to skip

New `SLEEP_PERCENTAGE` (survival `20`, unset/empty elsewhere means skip), forwarded through `REMOTE_RUN_ENV` in `common.sh` alongside `REMOTE_DIR`/`TMUX_SESSION`/ports. The hook and `live:apply` check `[ -n "${SLEEP_PERCENTAGE:-}" ]` before touching the gamerule.

Alternative (branch on `TMUX_SESSION` name or `REMOTE_DIR` path): rejected — fragile string matching against operator-chosen names.

### D4: `live-apply.sh` composes shared steps, no new mechanism

New `server/scripts/live-apply.sh` (flags: `--dry-run`, `--only <step>` for escape-hatch reuse) runs in order: gamerule → `simpletp reload` → `graves reload` → `sort reload` → `cjm reload` → `whitelist reload`. Each step is the existing block (send-keys, sleep, capture, newline-stripped grep, config re-read where applicable). `sleep.sh` becomes a thin delegate to `--only gamerule`; `rtp-range.sh` keeps its worldborder gate + config patch and delegates its reload tail to the shared step.

### D5: Task naming is `live:apply`, `sleep:apply` stays

`mise.toml` gains `[tasks."live:apply"]`. Rationale: `plugin:restart` reads as a full restart and invites confusion with `mise run restart`; `live:apply` says hot-apply without stopping. `sleep:apply` remains as a compat alias for the gamerule-only step. (A `plugin:restart` alias is a one-line follow-up if the operator wants it; not required for v1.)

### D6: Exact verify strings for graves/sort/cjm are discovered, not assumed

`simpletp reload`, gamerule, and `whitelist reload` have known-good greps in-repo. The `graves` / `sort` / `cjm` success lines on Paper 26.3 are confirmed by a read-only console spike during implementation; steps fail closed (abort naming the step) rather than matching loosely.

## Risks / Trade-offs

- [Risk] Ready-marker text varies across Paper builds; poll never matches → Mitigation: bounded poll with timeout, matching the full marker `Done (<time>)! For help, type "help"` (bare case-insensitive `Done` false-positives on plugin boot spam and injects before the console accepts input); timeout degrades to loud warning (D2), never blocks boot.
- [Risk] Pane line-wrapping splits the confirmation value across lines → Mitigation: keep the existing `tr -d '\n'` before grep pattern from `sleep.sh`.
- [Risk] Two operators inject console concurrently → Mitigation: steps are serial with short sleeps; no locking (accepted, same as today).
- [Risk] Hook leaks gamerule onto creative → Mitigation: gate defaults to skip when env is empty (D3); creative tasks never set the var.
- [Risk] A listed per-plugin reload prints different text on 26.3 → Mitigation: discovery spike first (D6); strict match, abort-by-name on mismatch.
- [Risk] Boot gains ~30-60s of polling on slow hosts → Mitigation: poll exits early on first `Done` match; typical adds only the gamerule round-trip (~3s).

## Migration Plan

1. Deploy syncs scripts + `mise.toml` (no jars, no world touch, no config-file changes).
2. Next `mise run restart` exercises the hook; `mise run live:apply --dry-run` then `mise run live:apply` exercises the hot path.
3. Docs: `RUNBOOK.md` (boot auto + `live:apply` replaces the manual `sleep:apply` note, `sleep:apply` documented as escape hatch), `PLAYER_ACCESS.md` unchanged (player-visible behavior identical).
4. Rollback: revert scripts + `mise.toml`; gamerule stays 20 (harmless) or revert manually with `gamerule players_sleeping_percentage 100` on survival console. No data migration involved.

## Open Questions

- Exact console success lines for `graves` / `sort` / `cjm` on this Paper build (answered by the implementation spike; does not change specs or approach).
- Whether to add a `plugin:restart` alias for `live:apply` (cosmetic; deferrable past v1).
- Poll interval/timeout tuning on labserv001's actual boot time (observable after first rollout; deferrable).
