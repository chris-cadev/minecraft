#!/usr/bin/env bash
# geyser-config: render Geyser-Spigot config.yml from template + .env and push
# it to labserv001 (0600). Runs as part of `mise run deploy`.
# The NetherNet token is a secret: required from .env (GEYSER_NXS_TOKEN),
# never committed, never echoed, piped via stdin like TUNNEL_SECRET.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars
require_var GEYSER_NXS_TOKEN

: "${GEYSER_BEDROCK_PORT:=19132}"
: "${GEYSER_AUTH_TYPE:=floodgate}"
: "${GEYSER_ADVERTISE:=}"

TEMPLATE="$REPO_ROOT/server/templates/geyser-config.yml"
if [ ! -f "$TEMPLATE" ]; then
  echo "error: template not found: $TEMPLATE" >&2
  exit 1
fi

# Escape for sed replacement (delimiter |) and YAML single quotes.
sed_escape() { printf '%s' "$1" | sed 's/[&|\\]/\\&/g'; }
token_esc="$(sed_escape "${GEYSER_NXS_TOKEN//\'/\'\'}")"
port_esc="$(sed_escape "$GEYSER_BEDROCK_PORT")"
auth_esc="$(sed_escape "$GEYSER_AUTH_TYPE")"

rendered="$(sed -e "s/@GEYSER_BEDROCK_PORT@/$port_esc/g" \
  -e "s/@GEYSER_NXS_TOKEN@/$token_esc/g" \
  -e "s/@GEYSER_AUTH_TYPE@/$auth_esc/g" "$TEMPLATE")"

if [ -n "$GEYSER_ADVERTISE" ]; then
  advertise_block="  advertise-addresses:
    - $GEYSER_ADVERTISE"
  rendered="$(printf '%s\n' "$rendered" | awk -v block="$advertise_block" '{ if ($0 == "@GEYSER_ADVERTISE_BLOCK@") { if (block != "") print block } else print }')"
else
  rendered="$(printf '%s\n' "$rendered" | grep -v '^@GEYSER_ADVERTISE_BLOCK@$')"
fi

if printf '%s\n' "$rendered" | grep -q '@GEYSER_\(BEDROCK_PORT\|NXS_TOKEN\|AUTH_TYPE\)@'; then
  echo "error: unrendered placeholders remain in Geyser config." >&2
  exit 1
fi

# --print: dry run, show rendered config without pushing (verificación local).
if [ "${1:-}" = "--print" ]; then
  printf '%s\n' "$rendered"
  exit 0
fi

set +x
printf '%s\n' "$rendered" | ssh_remote \
  "mkdir -p '$REMOTE_DIR/plugins/Geyser-Spigot' && cat > '$REMOTE_DIR/plugins/Geyser-Spigot/config.yml' && chmod 600 '$REMOTE_DIR/plugins/Geyser-Spigot/config.yml'"
echo "geyser config deployed (bedrock port $GEYSER_BEDROCK_PORT, auth $GEYSER_AUTH_TYPE)."
echo "Restart the server to apply: mise run restart"
