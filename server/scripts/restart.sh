#!/usr/bin/env bash
# restart: run remote run.sh restart on labserv001 over SSH.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars
ssh_remote "MC_VERSION='$MC_VERSION' PAPER_BUILD='$PAPER_BUILD' MC_MEMORY_MIN='$MC_MEMORY_MIN' MC_MEMORY_MAX='$MC_MEMORY_MAX' TMUX_SESSION='$TMUX_SESSION' EULA='$EULA' bash '$REMOTE_DIR/scripts/run.sh' restart ${@:-}"
