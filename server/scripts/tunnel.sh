#!/usr/bin/env bash
# tunnel agent lifecycle on labserv001 (server-tunnel).
# Usage: tunnel.sh {install|start|status}  (provider from TUNNEL_PROVIDER)
# Secret comes from .env (TUNNEL_SECRET), never committed, masked in local
# output via `set +x` around secret use.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

CMD="${1:-status}"

tunnel_install() {
  case "$TUNNEL_PROVIDER" in
    playit)
      echo "installing playit.gg agent to \$REMOTE_DIR/.tunnel ..."
      ssh_remote "mkdir -p '$REMOTE_DIR/.tunnel' && cd '$REMOTE_DIR/.tunnel' && arch=\$(uname -m) && case \"\$arch\" in x86_64) asset=playit-linux-amd64;; aarch64) asset=playit-linux-aarch64;; armv7l) asset=playit-linux-armv7;; i686|i386) asset=playit-linux-i686;; *) echo \"error: unsupported arch \$arch for playit agent\" >&2; exit 1;; esac && curl -fsSL --max-time 180 -o playit.tmp \"https://github.com/playit-cloud/playit-agent/releases/latest/download/\$asset\" && [ -s playit.tmp ] && mv playit.tmp playit && chmod +x playit && ./playit --help >/dev/null"
      echo "playit agent installed. Next: put the dashboard secret in .env (TUNNEL_SECRET), then mise run tunnel:start"
      ;;
    portwarp)
      echo "Portwarp fallback: create a TCP tunnel (local 25565) in the Portwarp dashboard,"
      echo "then set TUNNEL_PROVIDER=portwarp TUNNEL_SECRET=<token> in .env and run tunnel:start."
      echo "See docs/tunnels/how-to.md."
      ;;
    portr)
      echo "portr.dev is a self-hosted alternative (no hosted free relay, no UDP)."
      echo "Follow docs/tunnels/how-to.md to stand up your own edge first."
      return 1
      ;;
    *)
      echo "error: unknown TUNNEL_PROVIDER '$TUNNEL_PROVIDER' (want playit|portwarp|portr)." >&2
      return 1 ;;
  esac
}

tunnel_start() {
  require_var TUNNEL_SECRET
  set +x
  case "$TUNNEL_PROVIDER" in
    playit)
      # Store secret remote-side 0600, then launch agent in its own tmux session.
      printf '%s' "$TUNNEL_SECRET" | ssh_remote \
        "cat > '$REMOTE_DIR/.tunnel/.secret' && chmod 600 '$REMOTE_DIR/.tunnel/.secret' && tmux kill-session -t '$TUNNEL_SESSION' 2>/dev/null; tmux new-session -d -s '$TUNNEL_SESSION' -c '$REMOTE_DIR/.tunnel' \"./playit --secret \$(cat '$REMOTE_DIR/.tunnel/.secret')\""
      echo "tunnel agent (re)started in tmux session '$TUNNEL_SESSION'."
      echo "Claim/create the Minecraft Java tunnel (127.0.0.1:25565) in the playit.gg dashboard if new;"
      echo "the public *.at.ply.gg:port address persists across restarts."
      ;;
    portwarp)
      printf '%s' "$TUNNEL_SECRET" | ssh_remote \
        "cat > '$REMOTE_DIR/.tunnel/.secret' && chmod 600 '$REMOTE_DIR/.tunnel/.secret' && tmux kill-session -t '$TUNNEL_SESSION' 2>/dev/null; tmux new-session -d -s '$TUNNEL_SESSION' -c '$REMOTE_DIR/.tunnel' || true"
      echo "agent session '$TUNNEL_SESSION' ready; finish Portwarp setup per docs/tunnels/how-to.md."
      ;;
    *)
      echo "error: unknown TUNNEL_PROVIDER '$TUNNEL_PROVIDER'." >&2
      return 1 ;;
  esac
}

tunnel_status() {
  if ssh_remote "tmux has-session -t '$TUNNEL_SESSION' 2>/dev/null"; then
    echo "tunnel session '$TUNNEL_SESSION' ($TUNNEL_PROVIDER): alive (tmux)"
    ssh_remote "tmux capture-pane -p -t '$TUNNEL_SESSION' -S -30 2>/dev/null | grep -oiE '[a-z0-9.-]+\.(at\.ply\.gg|play\.gg)(:[0-9]+)?' | head -5 || true"
    echo "reattach: ssh -p $LABSERV_PORT $LABSERV_USER@$LABSERV_HOST -t \"tmux attach -t $TUNNEL_SESSION\""
    return 0
  fi
  # El agente también puede correr como daemon del sistema (p. ej. playitd
  # instalado por apt), fuera de tmux: no reportarlo como caído.
  if ssh_remote "pgrep -f 'playitd|playit-linux' >/dev/null 2>&1"; then
    echo "tunnel agent ($TUNNEL_PROVIDER): alive (system daemon, not tmux)"
    echo "check addresses in the playit.gg dashboard (no tmux pane to read)."
    return 0
  fi
  echo "tunnel session '$TUNNEL_SESSION' ($TUNNEL_PROVIDER): NOT running (run tunnel:start)."
  return 1
}

case "$CMD" in
  install) tunnel_install ;;
  start) tunnel_start ;;
  status) tunnel_status ;;
  *) echo "error: unknown tunnel command '$CMD' (want install|start|status)." >&2; exit 1 ;;
esac
