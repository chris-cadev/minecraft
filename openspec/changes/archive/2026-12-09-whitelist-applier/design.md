# Design

## Context

See proposal.md (Why). State of the world: approving in `/admin` only flips SQLite (`approved`); the in-game step is manual. The sibling change `whitelist-hot-reload` (in planning, no tasks yet) builds the laptop path (`mise run whitelist:add <instance> <player>` via tmux). The web plane runs on labserv001 via compose (`www` public + `admin` internal, shared SQLite volume). No SSH keys may enter any container.

## Goals / Non-Goals

**Goals:**
- One click in `/admin` grants in-game access on the right instance with the right variant (`whitelist` vs `fwhitelist`).
- Web plane holds exactly one revocable secret (`APPLIER_TOKEN`); SSH keys and deploy env stay out.
- Failures (instance down, applier unreachable) are visible per row with retry; approvals are never lost.

**Non-Goals:**
- Laptop/CLI path (owned by `whitelist-hot-reload`); ban/op management; auto-retry queue with backoff (fail visibly, operator retries); Discord DM automation.

## Decisions

1. **Applier language: python3 stdlib (`http.server` + `socket`) on the host, no tmux, no SSH.** Rationale: zero dependencies, already proven on labserv001; the game console is reached via RCON TCP on loopback. Alternatives considered: shell + socat (fragile HTTP parsing, rejected); node one-file server (unneeded — stdlib suffices); tmux send-keys (replaced: no delivery confirmation, extra moving part).
2. **Bind `127.0.0.1` + Bearer token; admin reaches it via `host-gateway`.** Rationale: no TLS needed on loopback; token is the only credential and is single-purpose + revocable. Alternative considered: Unix socket (cleaner, but docker `host-gateway` + volume-mounting the socket adds compose complexity for no real gain here).
3. **Instance→RCON-port map single-sourced (`server/scripts/rcon.map`).** Rationale: both instances' ports live in one file both humans and the applier read; no env-per-port drift. The sibling change keeps its own `instances.map` (instance → tmux session) for the laptop path; instance *names* (`survival`/`creative`) are the shared vocabulary. Alternative (ports in env) rejected — env already holds secrets, mixing addressing in would split the map.
4. **Execution via RCON socket, never a shell; validation before connect.** Rationale: player names are attacker-influenced (form input); regex per edition + length-capped protocol framing removes injection entirely. Timeouts bound every call; RCON passwords never leave the host or enter logs.
5. **Apply outcome is a column on the request, not a status overwrite.** Rationale: `approved` (moderator decision) and `applied`/`apply-error`/`instance-down` (execution fact) are independent; conflating them loses the audit trail ("approved but never applied").
6. **Hosting follows the tunnel-agent pattern (host tmux session, systemd documented as alternative).** Rationale: consistent with existing ops (`tunnel.sh` precedent); no new supervisor to learn.

## Risks / Trade-offs

- [Risk] Token leaks via compose env → Mitigation: env file `0600`, token never logged, rotation procedure in runbook (regen → both sides → restart).
- [Risk] SSRF/pivot through applier → Mitigation: no user-controlled URLs (fixed allowlist + localhost-only bind); body is data, never a target.
- [Risk] Bedrock gamertag with spaces breaks naive quoting → Mitigation: RCON body framing handles spaces natively (length-prefixed, no shell); charset regex allows them.
- [Risk] Sibling change renames a task/instance → Mitigation: shared instance vocabulary (`survival`/`creative`) + explicit dependency note in both changes' tasks.
- [Risk] RCON reachable beyond loopback → Mitigation: applier only dials 127.0.0.1; runbook documents denying remote RCON ports at the firewall; per-instance 64-hex passwords.

## Migration Plan

Fresh service. Rollout: deploy applier → smoke test (bad token 401, unknown instance 400, stopped instance `instance-down`, live `applied`) → wire admin call behind the same checks → e2e approve → `whitelist list` shows the player. Rollback: stop applier; admin shows the manual command (existing fallback text) — approvals and SQLite untouched.

## Open Questions

- None blocking. Runtime preflight (python3 vs node on labserv001) is task 1.1, not a question — the design works under either.
