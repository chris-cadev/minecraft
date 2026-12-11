#!/usr/bin/env bash
# sleep:apply — set players_sleeping_percentage=20 on the survival instance
# (spec: night-skip). Idempotent console task, re-run after a world restore.
# Survival only by design: no creative:* variant exists and none may be added
# (spec: night-skip / Creative instance unaffected).
# Thin delegate to the shared gamerule step in live-apply.sh (spec:
# live-apply); all console logic + verify lives there. Keeps this CLI.
# Usage: sleep.sh [--dry-run]
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

# Delegate (preserves --dry-run / --help passthrough; gate empty means skip).
exec bash "$SCRIPT_DIR/live-apply.sh" --only gamerule "$@"
