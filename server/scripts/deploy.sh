#!/usr/bin/env bash
# deploy: sync server payload to labserv001 without touching world data,
# then resolve the pinned Paper jar remotely.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

if ! command -v rsync >/dev/null 2>&1; then
  echo "error: rsync not found locally. Install rsync and retry." >&2
  exit 1
fi
RSYNC_KEY="$SSH_KEY"
case "$RSYNC_KEY" in "~/"*) RSYNC_KEY="$HOME/${RSYNC_KEY#~/}" ;; "~") RSYNC_KEY="$HOME" ;; esac

echo "syncing payload to $LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR ..."
# Never wipe world data: exclude worlds + logs. No --delete on world paths.
rsync -avz --exclude 'world*' --exclude 'logs/' --exclude '.tunnel/' --exclude 'work/' \
  -e "ssh -p $LABSERV_PORT -i $RSYNC_KEY -o BatchMode=yes" \
  "$REPO_ROOT/server/" "$LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR/"
ssh_remote "chmod +x '$REMOTE_DIR/scripts/'*.sh"

echo "resolving Paper jar remotely (MC_VERSION=$MC_VERSION PAPER_BUILD=$PAPER_BUILD) ..."
# shellcheck disable=SC2086
ssh_remote "MC_VERSION='$MC_VERSION' PAPER_BUILD='$PAPER_BUILD' MC_MEMORY_MIN='$MC_MEMORY_MIN' MC_MEMORY_MAX='$MC_MEMORY_MAX' TMUX_SESSION='$TMUX_SESSION' EULA='$EULA' bash '$REMOTE_DIR/scripts/run.sh' resolve"

echo "deploy OK: payload synced, world/ preserved, jar pinned to $MC_VERSION/$PAPER_BUILD."
echo "Next: mise run start   (status: mise run status, logs: mise run logs)"
