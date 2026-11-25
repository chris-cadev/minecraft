#!/usr/bin/env bash
# applier-service: lifecycle del applier en labserv001 (corre EN EL HOST).
# Uso: bash applier-service.sh {start|stop|restart|status}
# Lee el token de $REMOTE_DIR/.applier/token (0600), nunca de argumentos.
set -euo pipefail
REMOTE_DIR="${REMOTE_DIR:-$HOME/services/minecraft}"
APPLIER_DIR="$REMOTE_DIR/.applier"
TOKEN_FILE="$APPLIER_DIR/token"
SESSION="applier"
PORT="${APPLIER_PORT:-18080}"

die() { echo "error: $*" >&2; exit 1; }
[ -f "$TOKEN_FILE" ] || die "falta $TOKEN_FILE (0600). Generar con: openssl rand -hex 32 > $TOKEN_FILE && chmod 600 $TOKEN_FILE"

case "${1:-status}" in
  start)
    if tmux has-session -t "$SESSION" 2>/dev/null; then
      echo "applier: sesión '$SESSION' ya existe"
    else
      tmux new-session -d -s "$SESSION" \
        "APPLIER_TOKEN=$(cat "$TOKEN_FILE") APPLIER_PORT=$PORT exec python3 -u $REMOTE_DIR/scripts/applier.py >>$APPLIER_DIR/applier.log 2>&1"
      sleep 2
      tmux has-session -t "$SESSION" 2>/dev/null && echo "applier: iniciado (127.0.0.1:$PORT, log $APPLIER_DIR/applier.log)"
    fi
    ;;
  stop)
    tmux kill-session -t "$SESSION" 2>/dev/null && echo "applier: detenido" || echo "applier: no estaba corriendo"
    ;;
  restart)
    "$0" stop
    sleep 1
    "$0" start
    ;;
  status)
    if tmux has-session -t "$SESSION" 2>/dev/null; then
      echo "applier: sesión '$SESSION' activa"
      curl -s -o /dev/null -w "applier: POST sin auth → %{http_code} (esperado 401)\n" -X POST "http://127.0.0.1:$PORT/apply"
      echo "--- últimas líneas del log:"
      tail -n 5 "$APPLIER_DIR/applier.log" 2>/dev/null || echo "(sin log aún)"
    else
      echo "applier: DETENIDO (arrancar con: $0 start)"
      exit 1
    fi
    ;;
  *) die "uso: $0 {start|stop|restart|status}" ;;
esac
