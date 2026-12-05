#!/usr/bin/env bash
# op: hot grant/revoke of Minecraft operator privileges via the Paper console (no restart, no plugin).
# Usage: op.sh {add <player>|remove <player>} [--dry-run] [--help]
# Runs locally; sends `op ...` / `deop ...` to the instance tmux session over SSH.
# This is the tmux transport (same shape as whitelist.sh: common.sh + require_session + send-keys).
# Instance-aware: REMOTE_DIR/TMUX_SESSION select survival vs creative.
# Names pass through verbatim (Bedrock players: use their in-game spelling, dot prefix
# included when that is how they joined); the console reply decides success — output
# the game does not confirm exits non-zero.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

usage() {
  cat <<EOF
Usage: op.sh [add <player>|remove <player>] [--dry-run] [--help]

Env: REMOTE_DIR TMUX_SESSION (instance)

  add <player>     op <player> (grant operator privileges, hot)
  remove <player>  deop <player> (revoke operator privileges, hot)
EOF
}

DRY_RUN=0
CMD="${1:-}"
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --help|-h) usage; exit 0 ;;
    --dry-run) DRY_RUN=1 ;;
    *) ARGS+=("$arg") ;;
  esac
done
CMD="${ARGS[0]:-}"
PLAYER="${ARGS[1]:-}"

# Reject shell-metachars Paper names can never contain (they would break the
# remote command line). Bedrock in-game names with spaces are fine.
check_player() {
  if [ -z "${PLAYER:-}" ]; then
    echo "error: missing player name. Usage: op.sh $CMD <player>" >&2
    return 1
  fi
  case "$PLAYER" in
    *[\`\"\$\\!]*)
      echo "error: player name contains a shell metacharacter; refusing." >&2
      return 1 ;;
  esac
}

# Quote a console target when it contains spaces (Paper accepts double quotes
# on the console line).
cq() {
  case "$1" in
    *" "*) printf '"%s"' "$1" ;;
    *) printf '%s' "$1" ;;
  esac
}

console_cmd() {
  case "$CMD" in
    add)
      check_player || return 1
      echo "op $(cq "$PLAYER")" ;;
    remove)
      check_player || return 1
      echo "deop $(cq "$PLAYER")" ;;
    *) echo "error: unknown command '$CMD' (want add|remove)." >&2; usage >&2; return 1 ;;
  esac
}

cmd_send() { # <console-line> — guard session, send keys, show console tail
  local line="$1" esc
  # Single-quote the console line for the remote shell so embedded double
  # quotes (Bedrock "Name With Space") survive intact.
  esc="$(printf '%s' "$line" | sed "s/'/'\\\\''/g")"
  require_session || return 3
  ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' '$esc' C-m; sleep 2; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -30"
}

require_session() { # fail fast if the instance is down
  local hint="start"
  case "$REMOTE_DIR" in *creative*) hint="creative:start" ;; esac
  ssh_remote "tmux has-session -t '=$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1 || {
    echo "error: tmux session '$TMUX_SESSION' is not running (instance ${REMOTE_DIR##*/}). Start it first: mise run $hint" >&2
    return 3
  }
}

show_tail() { # <pane> — print only the reply lines, not raw server logs
  # The captured pane mixes the command answer with unrelated server logs
  # (chat, joins, plugins). Show lines mentioning the outcome; fall back to
  # a raw tail when nothing matches (e.g. an unexpected reply format).
  local pane="$1" rel
  rel="$(printf '%s' "$pane" | grep -iE "made .* operator|already .*operator|no longer|deop|op |error|invalid|syntax|exception|does not exist|unknown|nothing changed" | tail -n 6)"
  if [ -n "$rel" ]; then printf '%s\n' "$rel"; else printf '%s\n' "$pane" | tail -n 3; fi
}

case "$CMD" in
  add|remove)
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line)"
      exit 0
    fi
    require_session || exit 3
    out="$(cmd_send "$line")"
    show_tail "$out"
    if echo "$out" | grep -qiE "made .* operator|already .*operator|no longer .*operator"; then
      exit 0
    elif [ -n "$(echo "$out" | tr -d '[:space:]')" ] \
      && ! echo "$out" | grep -qiE "error|unable|could not|unexpected|fail|invalid|usage|does not exist|unknown|no player|incorrect argument|nothing changed"; then
      # Non-error output means the command landed (unstable confirm text).
      exit 0
    else
      echo "error: game did not confirm (unknown player?)" >&2
      exit 1
    fi ;;
  --help|-h|help|'') usage; exit 0 ;;
  *) echo "error: unknown command '$CMD'." >&2; usage >&2; exit 1 ;;
esac
