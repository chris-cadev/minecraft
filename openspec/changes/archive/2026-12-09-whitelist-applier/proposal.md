# Proposal

## Why

Approving a request in `/admin` only flips a SQLite status; the actual in-game whitelist step (`whitelist add` / `fwhitelist add` per instance + Discord DM) is still manual and disconnected, so approved players wait on an operator remembering to run console commands. Closing the loop with one click must not give the web plane SSH access to the game server.

## What Changes

- New host-local applier on `labserv001`: tiny HTTP service bound to `127.0.0.1:PORT` exposing `POST /apply {instance, player, bedrock}` authenticated with a revocable Bearer `APPLIER_TOKEN` (timing-safe compare, `openssl rand -hex 32` documented format).
- The applier validates input (Java `^[A-Za-z0-9_]{3,16}$`, Bedrock gamertags incl. spaces, instance from a fixed allowlist) and executes over the instance RCON connection (pure-socket client, never a shell), returning `applied` (only on game confirmation) / `instance-down` / `error` as JSON. No secrets in logs.
- The admin plane calls the applier on approve (edition decides `whitelist` vs `fwhitelist`, backend decides the instance) and reflects the result on the row (`aplicado` / `error` / reintentar); the approval itself is never lost on applier failure. Public `www` stays secret-free; no SSH keys enter any container.
- Hosting follows the tunnel-agent pattern (tmux session on the host, documented systemd alternative); the admin container reaches it via `host-gateway`. Rollback = stop the applier, admin falls back to showing the manual command.

## Capabilities

### New Capabilities

- `whitelist-applier`: host-local HTTP applier contract — endpoint, bearer auth, input validation, instance mapping, shell-free execution, JSON outcomes.
- `www-admin-apply`: admin integration — approve triggers the applier call with backend/edition mapping, row reflects applied/error/retry, no deploy secrets in the web plane.

### Modified Capabilities

- None.

## Impact

- New code: applier service (`server/scripts/applier.*`, RCON over stdlib
  sockets, no tmux/SSH), host startup wiring (`mise run applier:*`),
  `APPLIER_TOKEN` + per-instance `RCON_PASSWORD*` env (0600, never in git).
- Contract dependency on `whitelist-hot-reload` (in planning): instance names (`survival`/`creative`) must match on both sides; the laptop `mise` path in that change stays complementary (second trigger, console-driven). The shared `instances.map` (instance → tmux session) remains that change's mechanism; the applier uses `rcon.map` (instance → RCON port) instead since it no longer touches tmux.
- Docs: token generation/rotation, runbook (down-instance, retry), README updates. No new public routes, no game-server restarts.
