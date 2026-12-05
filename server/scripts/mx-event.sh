#!/usr/bin/env bash
# mx-event.sh — transiciones de ventana del calendario MX (add-mx-event-chest-plugin).
# Corre EN labserv001 desde el crontab de chris (CRON_TZ=America/Tijuana).
# Los textos salen de plugins/mx-events/calendar.tsv (fuente de verdad en repo).
# El evento activo lo fija el propio plugin: open → `mxevent set <kit>`,
# close → `mxevent clear` (escribe/borra plugins/MxEventChest/active.txt).
# Usage: mx-event.sh open|remind|close <kit>
#   open:   fija evento + otorga mxevent.<kit> a LP default + broadcast apertura.
#   remind: broadcast recordatorio.
#   close:  limpia evento + revoca mxevent.<kit> + broadcast cierre.
set -euo pipefail

ACTION="${1:-}"
KIT="${2:-}"
case "$ACTION" in open|remind|close) ;; *) echo "usage: $0 open|remind|close <kit>" >&2; exit 2;; esac
[ -n "$KIT" ] || { echo "usage: $0 open|remind|close <kit>" >&2; exit 2; }

REMOTE_DIR="${REMOTE_DIR:-/home/chris/services/minecraft}"
TMUX_SESSION="${TMUX_SESSION:-minecraft}"
CAL="$REMOTE_DIR/plugins/mx-events/calendar.tsv"
LOG="$REMOTE_DIR/logs/mx-event.log"

line="$(grep -P "^${KIT}\t" "$CAL" 2>/dev/null || true)"
if [ -z "$line" ]; then echo "mx-event: kit '$KIT' no está en calendar.tsv" >&2; exit 1; fi
label="$(echo "$line" | cut -f2)"
open_msg="$(echo "$line" | cut -f3)"
remind_msg="$(echo "$line" | cut -f4)"
close_msg="$(echo "$line" | cut -f5)"

if ! tmux has-session -t "=$TMUX_SESSION" 2>/dev/null; then
  echo "$(date '+%F %T') $ACTION $KIT: tmux '$TMUX_SESSION' no corre, salto." | tee -a "$LOG"
  exit 0
fi

send() { tmux send-keys -t "=$TMUX_SESSION:" "$1" C-m; sleep 1; }

case "$ACTION" in
  open)
    send "mxevent set $KIT"
    send "lp group default permission set mxevent.$KIT true"
    sleep 2
    send "say $open_msg"
    ;;
  remind)
    send "say $remind_msg"
    ;;
  close)
    send "mxevent clear"
    send "lp group default permission unset mxevent.$KIT"
    sleep 2
    send "say $close_msg"
    ;;
esac
sleep 1
echo "$(date '+%F %T') $ACTION $KIT ($label) OK" | tee -a "$LOG"
