#!/usr/bin/env bash
# applier-ctl: control local del applier remoto (llama a applier-service.sh en labserv001).
# Uso: bash server/scripts/applier-ctl.sh {start|stop|restart|status}
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars
ACTION="${1:-status}"
case "$ACTION" in
  start|stop|restart|status|smoke|tunnel) ;;
  *) echo "error: uso: $0 {start|stop|restart|status|smoke|tunnel}" >&2; exit 1 ;;
esac
if [ "$ACTION" = "tunnel" ]; then
  # Forward local (para `npm run dev`): 127.0.0.1:18882 -> applier en labserv001.
  KEY="$SSH_KEY"
  case "$KEY" in
    "~/"*) KEY="$HOME/${KEY#~/}" ;;
    "~") KEY="$HOME" ;;
  esac
  ssh -f -N -o ExitOnForwardFailure=yes -o BatchMode=yes \
    -L 18882:127.0.0.1:18080 -p "$LABSERV_PORT" -i "$KEY" "$LABSERV_USER@$LABSERV_HOST" \
    && echo "túnel: 127.0.0.1:18882 -> $LABSERV_HOST:18080 (APPLIER_URL=http://127.0.0.1:18882)"
  exit 0
fi
if [ "$ACTION" = "smoke" ]; then
  ssh_remote "bash '$REMOTE_DIR/scripts/applier-smoke.sh'"
else
  ssh_remote "bash '$REMOTE_DIR/scripts/applier-service.sh' '$ACTION'"
fi
