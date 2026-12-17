#!/usr/bin/env bash
# mx-event.sh — transiciones de ventana del calendario MX (add-mx-event-chest-plugin).
# Corre EN labserv001 desde el crontab de chris (CRON_TZ=America/Tijuana).
# Los textos salen de plugins/mx-events/calendar.tsv (fuente de verdad en repo).
# El evento activo lo fija el propio plugin: open → `mxevent set <kit>`,
# close → `mxevent clear` (escribe/borra plugins/MxEventChest/active.txt).
# Usage: mx-event.sh open|remind|close|repesca <kit> | reconcile
#   open:     fija evento + otorga mxevent.<kit> a LP default + broadcast apertura.
#   remind:   broadcast recordatorio.
#   repesca:  broadcast del último día (columna 6 de calendar.tsv, con respaldo).
#   close:    limpia evento + revoca el kit realmente activo + broadcast cierre.
#   reconcile: repara puntero/permiso si el cron se perdió una transición.
set -euo pipefail

ACTION="${1:-}"
KIT="${2:-}"

case "$ACTION" in
  open|remind|close|repesca)
    [ -n "$KIT" ] || { echo "usage: $0 open|remind|close|repesca <kit> | reconcile" >&2; exit 2; }
    ;;
  reconcile) ;;
  *) echo "usage: $0 open|remind|close|repesca <kit> | reconcile" >&2; exit 2 ;;
esac

REMOTE_DIR="${REMOTE_DIR:-/home/chris/services/minecraft}"
TMUX_SESSION="${TMUX_SESSION:-minecraft}"
CAL="$REMOTE_DIR/plugins/mx-events/calendar.tsv"
WIN="$REMOTE_DIR/plugins/MxEventChest/windows.yml"
ACTIVE="$REMOTE_DIR/plugins/MxEventChest/active.txt"
LOG="$REMOTE_DIR/logs/mx-event.log"
export TZ="${TZ:-America/Tijuana}"

log() {
  echo "$(date '+%F %T') $*" | tee -a "$LOG"
}

has_session() {
  tmux has-session -t "=$TMUX_SESSION" 2>/dev/null
}

send() {
  tmux send-keys -t "=$TMUX_SESSION:" "$1" C-m
  sleep 1
}

active_kit() {
  [ -f "$ACTIVE" ] && tr -d '[:space:]' < "$ACTIVE" || true
}

# "kit start end" por ventana (fechas YYYY-MM-DD, comparables como texto).
windows() {
  awk '
    /^[a-z0-9-]+:[[:space:]]*$/ { kit=$1; sub(/:$/, "", kit); start=""; end=""; next }
    /^[[:space:]]+start:/ { v=$2; gsub(/"/, "", v); start=v; next }
    /^[[:space:]]+end:/ {
      v=$2; gsub(/"/, "", v); end=v
      if (kit != "" && start != "" && end != "") print kit, start, end
      kit=""; start=""; end=""; next
    }
  ' "$WIN" 2>/dev/null || true
}

count_lines() {
  awk 'NF { n++ } END { print n + 0 }'
}

covering_today() {
  local today
  today="$(date +%F)"
  windows | awk -v today="$today" '$2 <= today && today <= $3 { print $1 }'
}

covers_today() { # <kit>
  local today
  today="$(date +%F)"
  windows | awk -v k="$1" -v today="$today" \
    '$1 == k && $2 <= today && today <= $3 { found = 1 } END { exit !found }'
}

calendar_line() {
  awk -F'\t' -v k="$KIT" '$1 == k { print; exit }' "$CAL" 2>/dev/null || true
}

do_open() {
  local active covering n
  active="$(active_kit)"
  covering="$(covering_today)"
  n="$(printf '%s\n' "$covering" | count_lines)"
  if [ "$n" -gt 1 ]; then
    log "open $KIT: $n ventanas vigentes (solape), no cambio"
    return
  fi
  if ! covers_today "$KIT"; then
    log "open $KIT: su ventana no cubre hoy, no cambio"
    return
  fi
  if [ -n "$active" ] && covers_today "$active"; then
    log "open $KIT: ya hay activo $active, no cambio"
    return
  fi
  send "mxevent set $KIT"
  send "lp group default permission set mxevent.$KIT true"
  if [ -n "$active" ] && [ "$active" != "$KIT" ]; then
    send "lp group default permission unset mxevent.$active"
  fi
  sleep 2
  send "say $OPEN_MSG"
}

do_close() {
  local active revoke
  active="$(active_kit)"
  revoke="${active:-$KIT}"
  if [ -n "$active" ] && [ "$active" != "$KIT" ]; then
    log "close $KIT: el activo real era $active"
  fi
  send "mxevent clear"
  send "lp group default permission unset mxevent.$revoke"
  sleep 2
  send "say $CLOSE_MSG"
}

do_repesca() {
  local msg
  msg="$(printf '%s\n' "$LINE" | cut -f6)"
  if [ -z "$msg" ]; then
    msg="Repesca de $LABEL: último día. Plaza (/spawn) o /reclamo, 1x por jugador."
  fi
  send "say $msg"
}

do_reconcile() {
  local active covering n kit
  has_session || { log "reconcile: tmux no corre, salto"; return; }
  active="$(active_kit)"
  covering="$(covering_today)"
  n="$(printf '%s\n' "$covering" | count_lines)"
  if [ -n "$active" ] && ! covers_today "$active"; then
    send "mxevent clear"
    send "lp group default permission unset mxevent.$active"
    log "reconcile: cierra $active (fuera de ventana)"
    active=""
  fi
  if [ "$n" -eq 1 ]; then
    kit="$(printf '%s\n' "$covering" | head -1)"
    if [ "$active" != "$kit" ]; then
      if [ -n "$active" ]; then
        send "lp group default permission unset mxevent.$active"
      fi
      send "mxevent set $kit"
      send "lp group default permission set mxevent.$kit true"
      log "reconcile: abre $kit"
    else
      log "reconcile: $kit ya activo"
    fi
  elif [ "$n" -gt 1 ]; then
    log "reconcile: conflicto, $n ventanas vigentes; no abro"
  else
    log "reconcile: sin ventana hoy"
  fi
}

if [ "$ACTION" = "reconcile" ]; then
  do_reconcile
  exit 0
fi

LINE="$(calendar_line)"
if [ -z "$LINE" ]; then
  echo "mx-event: kit '$KIT' no está en calendar.tsv" >&2
  exit 1
fi
LABEL="$(printf '%s\n' "$LINE" | cut -f2)"
OPEN_MSG="$(printf '%s\n' "$LINE" | cut -f3)"
REMIND_MSG="$(printf '%s\n' "$LINE" | cut -f4)"
CLOSE_MSG="$(printf '%s\n' "$LINE" | cut -f5)"

has_session || { log "$ACTION $KIT: tmux no corre, salto"; exit 0; }

case "$ACTION" in
  open) do_open ;;
  remind) send "say $REMIND_MSG" ;;
  close) do_close ;;
  repesca) do_repesca ;;
esac

sleep 1
log "$ACTION $KIT ($LABEL) OK"
