#!/usr/bin/env bash
# whitelist: hot whitelist management via the Paper console (no restart, no plugin).
# Usage: whitelist.sh {add <player>|remove <player>|list|reload|on|off} [--dry-run] [--help]
# Runs locally; sends `whitelist ...` to the instance tmux session over SSH.
# Instance-aware: REMOTE_DIR/TMUX_SESSION select survival vs creative.
# Direct-to-server: no repo-local whitelist file, no sync step, no DB writes.
# `reload` re-reads the remote whitelist.json owned by Paper.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

usage() {
  cat <<EOF
Usage: whitelist.sh [add <player>|remove <player>|list|reload|on|off] [--dry-run] [--help]

Env: REMOTE_DIR TMUX_SESSION (instance)

  add <player>     whitelist add <player>      (exact Java name or Bedrock Gamertag)
  remove <player>  whitelist remove <player>
  list             whitelist list
  reload           whitelist reload (re-read remote whitelist.json from disk)
  on|off           whitelist on|off (enforce or not)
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
# remote command line). Bedrock Gamertags allow spaces — those are fine.
check_player() {
  if [ -z "${PLAYER:-}" ]; then
    echo "error: missing player name. Usage: whitelist.sh $CMD <player>" >&2
    return 1
  fi
  case "$PLAYER" in
    *[\`\"\$\\!]*)
      echo "error: player name contains a shell metacharacter; refusing." >&2
      return 1 ;;
  esac
}

console_cmd() {
  case "$CMD" in
    add) check_player && echo "whitelist add $PLAYER" ;;
    remove) check_player && echo "whitelist remove $PLAYER" ;;
    list) echo "whitelist list" ;;
    reload) echo "whitelist reload" ;;
    on) echo "whitelist on" ;;
    off) echo "whitelist off" ;;
    *) echo "error: unknown command '$CMD' (want add|remove|list|reload|on|off)." >&2; usage >&2; return 1 ;;
  esac
}

cmd_send() { # <console-line> — guard session, send keys, show console tail
  local line="$1"
  require_session || return 3
  ssh_remote "tmux send-keys -t '$TMUX_SESSION' \"$line\" C-m; sleep 1; tmux capture-pane -p -t '$TMUX_SESSION' -S -8"
}

require_session() { # fail fast if the instance is down
  local hint="start"
  case "$REMOTE_DIR" in *creative*) hint="creative:start" ;; esac
  ssh_remote "tmux has-session -t '$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1 || {
    echo "error: tmux session '$TMUX_SESSION' is not running (instance ${REMOTE_DIR##*/}). Start it first: mise run $hint" >&2
    return 3
  }
}

is_listed() { # <player> — true if Paper's whitelist list contains the name
  local player="$1" esc out
  esc="$(printf '%s' "$player" | sed 's/[][\\.^$*+?{}()|]/\\&/g')"
  out="$(ssh_remote "tmux send-keys -t '$TMUX_SESSION' 'whitelist list' C-m; sleep 1; tmux capture-pane -p -t '$TMUX_SESSION' -S -6")"
  echo "$out" | grep -qiE "(^|[:,] )$esc([, ]|$)"
}

case "$CMD" in
  remove)
    # Paper 26.3 NPEs (caught, harmless but noisy) when removing a name that
    # is not listed — check first and report cleanly instead.
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would check list, then send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line)"
      exit 0
    fi
    require_session || exit 3
    if ! is_listed "$PLAYER"; then
      echo "'$PLAYER' is not on the whitelist of instance ${REMOTE_DIR##*/}; nothing to remove."
      exit 0
    fi
    out="$(cmd_send "$line")"
    echo "$out" | tail -n 3
    if echo "$out" | grep -qiE "Removed .+ from the whitelist"; then
      exit 0
    else
      echo "error: game did not confirm removal" >&2
      exit 1
    fi ;;
  add)
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line)"
      exit 0
    fi
    require_session || exit 3
    out="$(cmd_send "$line")"
    echo "$out" | tail -n 3
    if echo "$out" | grep -qiE "Added .+ to the whitelist|already whitelisted|is already whitelisted"; then
      exit 0
    else
      echo "error: game did not confirm (unknown player?)" >&2
      exit 1
    fi ;;
  list|reload|on|off)
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line)"
      exit 0
    fi
    cmd_send "$line" ;;
  --help|-h|help|'') usage; exit 0 ;;
  *) echo "error: unknown command '$CMD'." >&2; usage >&2; exit 1 ;;
esac
