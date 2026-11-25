# Player access

Share the address from `mise run tunnel:status` (default playit.gg free):

- **Java Edition:** Multiplayer → Add Server → paste the full `host:port`
  (looks like `something.at.ply.gg:12345`). No mods or extra software needed.
- **Address (fill in after `tunnel:start`):** `(not published yet — run `mise run tunnel:status`)`
- **Server version:** see `MC_VERSION` in `.env` (clients must match major version).

## Bedrock caveat

Bedrock (UDP 19132) needs the playit **NetherNet** tunnel type with agent
≥1.2.0 — the old RakNet tunnel broke with Bedrock 26.60 (Oct 2026).
Java play is the default path; see `docs/tunnels/` for provider details and
the Portwarp fallback.
