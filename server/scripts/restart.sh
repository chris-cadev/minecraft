#!/usr/bin/env bash
# restart: run remote run.sh restart on labserv001 over SSH.
# Instance-aware: REMOTE_DIR/TMUX_SESSION/ports flow through REMOTE_RUN_ENV.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars
# shellcheck disable=SC2086
ssh_remote "$REMOTE_RUN_ENV bash '$REMOTE_DIR/scripts/run.sh' restart ${@:-}"
