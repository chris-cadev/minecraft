# Player access

Share the address from `mise run tunnel:status` (default playit.gg free):

- **Java Edition:** Multiplayer → Add Server → paste the full `host:port`
  (looks like `something.at.ply.gg:12345`). No mods or extra software needed.
- **Address (fill in after `tunnel:start`):** `(not published yet — run `mise run tunnel:status`)`
- Java **survival** (principal): mismo host, puerto **25565**, Bedrock **19132** (vía NetherNet).
- Java **creativo** (plano): mismo host, puerto **25566**, Bedrock **19133** directo (sin túnel por ahora — solo red local/VPN; pedir túnel si hace falta exponerlo).

- **Server version:** see `MC_VERSION` in `.env` (clients must match major version; both servers run 26.3).

## Bedrock (same world, via Geyser)

Bedrock clients join the **same world** through Geyser, with Floodgate so no
Java (Microsoft) account is needed — any Bedrock player you invite can join.

- **Bedrock address:** same host as Java, port **19132** (UDP). If the tunnel
  publishes a separate Bedrock port, use exactly what `mise run tunnel:status`
  shows.
- In-game: Play → Servers → Add Server with that address + port.

## Primer ingreso: registra tu password

1. Entra con tu nick whitelisteado.
2. Escribe `/register <password> <password>` (dos veces la misma).
3. En siguientes sesiones: `/login <password>`.
4. Tienes 60 segundos; si te patea por tiempo, vuelve a entrar e inténtalo de nuevo.

Notes:

- The server's Bedrock listener is the playit **NetherNet** tunnel type with
  agent ≥1.2.0 (the old RakNet tunnel broke with Bedrock 26.60, Oct 2026).
  Geyser ≥2.12 defaults its Bedrock transport to NetherNet-compatible settings.
- Java and Bedrock players share one world, one inventory, one chat.
