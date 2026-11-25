# Your first public tunnel

This walks through the safe default path. This is not the full production
setup — follow [How-to](how-to.md) afterwards for tmux supervision and secrets.

## What you will learn

How a player on the public internet reaches a PaperMC server on `labserv001`
without router port forwarding, using the free playit.gg agent.

## Prerequisites

- SSH access to `labserv001` (key auth).
- PaperMC running locally on `labserv001:25565` (Java edition).
- A free playit.gg account (claim the secret from the dashboard, keep it in `.env`, never commit it).

## Steps

1. **Install the agent on labserv001.** Follow the official playit.gg Linux
   install for your architecture. Do not paste the secret into chat or logs.
2. **Claim the tunnel.** Run the agent once interactively, enter the claim
   code/secret from the dashboard, and create a **Minecraft Java** tunnel
   pointing at `127.0.0.1:25565`.
3. **Note the public address.** It looks like
   `something.at.ply.gg:12345`. That address persists across agent restarts
   on the free plan.
4. **Connect with a vanilla client.** In Minecraft Java: Multiplayer → Add
   Server → paste the full `host:port`. No mods or tunnel software needed
   on the player side.
5. **Stop and restart the agent.** Confirm the address stays the same and
   players can reconnect.

## What you just learned

- The agent opens an outbound connection, so no inbound firewall rule or
  router login is needed.
- The public address is stable on free playit.gg; the routing is shared
  anycast (region pinning is Premium-only).
- Bedrock is a separate path: since Bedrock 26.60 (Oct 2026) the old RakNet
  tunnel no longer works — use the **NetherNet** tunnel type with agent
  ≥1.2.0. This tutorial covers Java only.

## Next

- [How-to](how-to.md): run the agent supervised in tmux, wire `TUNNEL_SECRET` via `.env`, check status.
- [Explanation](explanation.md): why this works and what the alternatives (Portwarp, portr.dev, Tailscale, …) change.
