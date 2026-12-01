#!/usr/bin/env bash
# sleep:apply — set players_sleeping_percentage=20 on the survival instance
# (spec: night-skip). Idempotent console task, re-run after a world restore.
# Survival only by design: no creative:* variant exists and none may be added
# (spec: night-skip / Creative instance unaffected).
# Usage: sleep.sh [--dry-run]
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

PCT="${SLEEP_PERCENTAGE:-20}"
DRY_RUN=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    *) echo "error: unknown argument '$arg' (usage: sleep.sh [--dry-run])" >&2; exit 1 ;;
  esac
done

if [ "$DRY_RUN" = 1 ]; then
  echo "(dry-run: would send 'gamerule players_sleeping_percentage $PCT' to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST, then query it back)"
  exit 0
fi

if ! ssh_remote "tmux has-session -t '=$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1; then
  echo "error: tmux session '$TMUX_SESSION' is not running. Start it first: mise run start" >&2
  exit 1
fi

# Set, then query back and match only the query's answer line — never the
# echoed command line (it also contains the value). MC 26.x renamed gamerules
# to snake_case (`playersSleepingPercentage` no longer parses); the pane wraps
# long lines, so newlines are stripped before matching.
out="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' 'gamerule players_sleeping_percentage $PCT' C-m; sleep 1; tmux send-keys -t '=$TMUX_SESSION:' 'gamerule players_sleeping_percentage' C-m; sleep 2; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -10")"
flat="$(printf '%s' "$out" | tr -d '\n')"

if printf '%s' "$flat" | grep -qE "currently set to $PCT([^0-9]|$)"; then
  echo "sleep: players_sleeping_percentage=$PCT confirmed on survival (tmux '$TMUX_SESSION')."
else
  echo "error: could not confirm players_sleeping_percentage=$PCT on the console." >&2
  echo "$out" | tail -8 >&2
  exit 1
fi
