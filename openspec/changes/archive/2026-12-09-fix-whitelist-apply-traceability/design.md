# Design

## Context

See `proposal.md` for motivation. Current state: `www/src/pages/api/admin/decide.ts` marks approved via `decideRequest()` (`WHERE status='pending'`, so a second POST returns 400), then `buildTargets()` with a closed `BACKEND_INSTANCE = { principal, creativo }` map, then `applyAll()` over RCON (`www/src/lib/applier.ts` -> `server/scripts/applier.py`). `whitelist.sh` does the same logical command over tmux+SSH but with extras the applier lacks (dot-strip, space quoting, `fix_offline_uuid` + `whitelist reload` for `ONLINE_MODE=off`, dual remove + kick/deop). `applier.py` docstring and `instances.map` header still say `tmux send-keys` while the code is RCON against `rcon.map`. `ManualCmd` renders nothing when `apply_target IS NULL`, and `retry.ts` then has nothing to retry. Chat (`chat.ts` + `curateChatMessage WHERE status != ?`) 400s on a same-state re-submit. No endpoint logs anything; the only trace is the `note`/`apply_state` columns.

Constraints: keep Basic + signed CSRF + Origin check; never log `APPLIER_TOKEN`, password hashes or bodies; `apply_state`/`apply_target`/`note` columns already exist (no destructive migration); Astro SSR + `node:sqlite` + Python stdlib only.

## Goals / Non-Goals

**Goals:**
- Every admin POST leaves one correlatable trace (UI detail + server log line) with the attempted command and the game/applier answer.
- Failed approves always show a recovery path (manual command + working retry).
- Both entry points (panel RCON applier, laptop tmux script) resolve Java vs Bedrock and confirm success by the same documented rule.
- Double submits become harmless redirects.

**Non-Goals:**
- No auth redesign (no sessions, no per-moderator identity beyond Basic user).
- No new persistence (no new tables; reuse `note`/`apply_target`/`apply_state`).
- No auto-kick/deop from the panel path; kick/deop stay in `whitelist.sh`.
- No Floodgate/Paper version upgrade in this change.

## Decisions

1. **Read-before-write idempotency in `decide.ts` / `chat.ts`.**
   Fetch the row first (`getRequest` / message lookup); if it already carries the requested decision/status, return 303 without mutating. Rationale: the current `WHERE`-guard conflates "already done" with "invalid id", which is why a double-click renders a 400 page. Alternative (widen `WHERE` + compare `changes`) rejected: it loses the distinction in the log. Specs: idempotent requirement.

2. **Always store attempted targets, even on pre-flight failure.**
   `setApplyOutcome(id, state, targetsJson)` is called with the resolved targets (or the attempted list plus `unknownBackends` detail) instead of `NULL`. Rationale: today `NULL` makes `ManualCmd` empty and `retry` a guaranteed second failure. Alternative (separate `attempt` column) rejected: reuses existing columns, no migration. `retry.ts` then replays the stored targets.

3. **Single documented name-resolution table, three implementations.**
   One contract (explicit `--java/--bedrock` or `bedrock flag` wins; else strict `^[A-Za-z0-9_]{3,16}$` -> vanilla `whitelist`, otherwise Floodgate `fwhitelist` with one leading dot stripped and space-quoting) mirrored in `applier.ts`, `applier.py` and `whitelist.sh`, each with its own test (`admin-csrf`-style + `test_applier.py` + shell dry-run). Rationale: TS/Python/bash cannot import each other; a shared doc table plus per-side tests is the cheapest true single source. Alternative (codegen) rejected as overkill.

4. **Offline-UUID rule made explicit and symmetric.**
   Either both paths do `fix_offline_uuid + whitelist reload` for Java when `ONLINE_MODE=off`, or the applier explicitly returns `apply-error: requiere fix offline UUID (ver whitelist.sh)` instead of a silent false `applied`. Decision leans to porting the fix into `applier.py` (it already reads `whitelist.json` semantics via RCON `whitelist reload`). Alternative (document as known gap) kept as fallback if RCON file access proves unavailable from the applier container.

5. **Structured one-line server logs, UI detail passthrough.**
   `console.error('[admin] action=decide id=.. nick=.. state=.. detail=.. reason=..')` in each admin route and `applier: <state> instance=.. player=.. detail=..` in `applier.py` (detail already truncated to 200 chars, secrets never logged). The UI `note` column shows the same `detail` the log carries. Alternative (new audit table) rejected per Non-Goals.

6. **Docstring/contract cleanup.**
   `applier.py` header and `instances.map` header rewritten to state RCON transport + `rcon.map` allowlist, keeping `instances.map` as the tmux-session registry for `whitelist.sh` only.

## Risks / Trade-offs

- [Risk] Paper/Floodgate reply text drifts again (`VANILLA_CONFIRM_RE` / `BEDROCK_ERROR_RE` brittle) → Mitigation: log raw `detail` (truncated) so the next drift is classifiable from logs; keep `whitelist.sh` and `applier.py` regexes adjacent in review.
- [Risk] Offline-UUID rewrite races a concurrent Paper write → Mitigation: read-modify-write + immediate `whitelist reload`, same order as `whitelist.sh`; failure surfaces as `apply-error`, never silent.
- [Risk] Storing attempted targets could resend to a wrong instance after a config fix → Mitigation: `retry` re-resolves backend names through the current map and refuses silently-renamed instances, logging `unknownBackends`.
- [Risk] Idempotent 303 could mask a confused moderator (approved, but they meant rejected) → Mitigation: state stays decided; changing it requires explicit `reopen`, which stays logged.
- [Trade-off] Duplicated name-resolution logic in three languages vs single implementation: accepted, fenced by the contract table + tests.

## Migration Plan

1. Deploy `www` first (idempotency + target preservation + UI detail are safe against the old applier).
2. Deploy `applier.py` (logging + name rule + offline-UUID handling) and update its docstring; no restart of game servers needed.
3. Update `instances.map` / `rcon.map` headers; no port changes.
4. Rollback: stop the applier container — the panel falls back to the (now always rendered) manual command; SQLite rows already carry enough to finish by hand via `whitelist.sh`.

## Open Questions

- ¿Cuál es el valor real de `ONLINE_MODE` en producción y los `backend` canónicos en el `SERVERS_JSON` vigente? (Determina si el fix offline-UUID es ruta caliente o borde; no cambia specs ni tareas.)
- ¿Qué build exacta de Floodgate responde hoy a `fwhitelist add`? (Solo refina las regex de confirmación.)
