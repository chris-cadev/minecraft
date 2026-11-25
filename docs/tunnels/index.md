# Tunnels for the labserv001 Minecraft server

Public access for a PaperMC server behind NAT/CGNAT, researched Nov 2026.

Start from what you want to do:

- [Tutorial](tutorial.md) — first tunnel end-to-end on a safe path (playit.gg).
- [How-to guides](how-to.md) — install the default agent, switch provider, run under tmux, rotate the secret.
- [Reference](reference.md) — provider comparison table incl. [portr.dev](https://portr.dev/), env vars, commands, ports.
- [Explanation](explanation.md) — why a tunnel is needed, TCP vs UDP, why playit.gg is the default and where portr.dev fits.

Default decision: **playit.gg free** for public Java play (no player-side
software, persistent address). **Portwarp free** is the documented fallback.
**portr.dev** is a self-hosted alternative, not the default — see
[Explanation](explanation.md) and [Reference](reference.md) for why.
