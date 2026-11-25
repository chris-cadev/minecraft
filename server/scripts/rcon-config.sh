#!/usr/bin/env bash
# rcon-config: enable Paper RCON for the applier (whitelist-applier change).
#
# - Ensures enable-rcon=true, rcon.port (from rcon.map), rcon.password in the
#   instance server.properties. Paper applies it on (re)start.
# - Merges the instance password into the applier store
#   ($APPLIER_STORE) as `instance=hexpass` lines for applier.py to read.
# - The secret travels local env -> stdin pipe -> remote 0600 files only.
#   It never appears on any command line, in git, or in logs.
#
# Usage: RCON_PASSWORD=... bash server/scripts/rcon-config.sh
# Creative: REMOTE_DIR=.../minecraft-creative RCON_INSTANCE=creative \
#           RCON_PASSWORD=... bash server/scripts/rcon-config.sh
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars
require_var RCON_PASSWORD

INSTANCE="${RCON_INSTANCE:-survival}"
MAP="$REPO_ROOT/server/scripts/rcon.map"
PORT="$(grep -E "^${INSTANCE}=" "$MAP" | cut -d= -f2)"
if [ -z "${PORT:-}" ]; then
  echo "error: no RCON port for instance '$INSTANCE' in server/scripts/rcon.map" >&2
  exit 1
fi
STORE="${APPLIER_STORE:-/home/chris/services/minecraft/.applier/rcon.env}"

echo "configuring RCON for instance '$INSTANCE' (port $PORT) ..."
printf '%s' "$RCON_PASSWORD" | ssh_remote "bash '$REMOTE_DIR/scripts/rcon-remote.sh' '$INSTANCE' '$PORT' '$STORE' '$REMOTE_DIR'"
echo "rcon-config: OK. Paper necesita restart para aplicar (mise run restart / creative:restart)."
