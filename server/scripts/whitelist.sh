#!/usr/bin/env bash
# whitelist: hot whitelist management via the Paper console (no restart, no plugin).
# Usage: whitelist.sh {add <player>|remove <player>|list|reload|on|off} [--dry-run] [--help]
# Runs locally; sends `whitelist ...` / `fwhitelist ...` to the instance tmux session over SSH.
# This is the tmux transport. The /admin panel uses the RCON transport instead
# (server/scripts/applier.py + rcon.map) with the same name-resolution table:
# --bedrock/--java wins, else strict Java ^[A-Za-z0-9_]{3,16}$ → vanilla
# `whitelist`, anything else → Floodgate `fwhitelist` (one leading "." stripped,
# spaces quoted). Keep the three implementations in sync (also www apply-store.ts).
# Instance-aware: REMOTE_DIR/TMUX_SESSION select survival vs creative.
# Direct-to-server: no repo-local whitelist file, no sync step, no DB writes.
# `reload` re-reads the remote whitelist.json owned by Paper.
# `remove` also kicks the player when online (vanilla `whitelist remove` alone
# never kicks, and rejoin stays allowed until they disconnect).
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

usage() {
  cat <<EOF
Usage: whitelist.sh [add <player>|remove <player>|list|reload|on|off] [--dry-run] [--help]

Env: REMOTE_DIR TMUX_SESSION (instance)

  add <player>     whitelist/fwhitelist add <player> (Java name or Bedrock Gamertag, dot prefix optional)
  remove <player>  whitelist/fwhitelist remove <player> + kick when online (dot prefix optional)
  list             whitelist list (Bedrock entries show with the "." prefix)
  reload           whitelist reload (re-read remote whitelist.json from disk)
  on|off           whitelist on|off (enforce or not)

Flags (add/remove only):
  --bedrock        force the Floodgate list (needed when a Bedrock Gamertag
                   looks like a Java name, e.g. "Steve123" — auto-detect
                   would wrongly send it to vanilla `whitelist`)
  --java           force the vanilla list
EOF
}

DRY_RUN=0
MODE=auto
CMD="${1:-}"
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --help|-h) usage; exit 0 ;;
    --dry-run) DRY_RUN=1 ;;
    --bedrock)
      if [ "$MODE" = "java" ]; then echo "error: --bedrock and --java are mutually exclusive." >&2; exit 1; fi
      MODE=bedrock ;;
    --java)
      if [ "$MODE" = "bedrock" ]; then echo "error: --bedrock and --java are mutually exclusive." >&2; exit 1; fi
      MODE=java ;;
    *) ARGS+=("$arg") ;;
  esac
done
CMD="${ARGS[0]:-}"
PLAYER="${ARGS[1]:-}"

# Reject shell-metachars Paper names can never contain (they would break the
# remote command line). Bedrock Gamertags allow spaces — those are fine.
check_player() {
  if [ -z "${PLAYER:-}" ]; then
    echo "error: missing player name. Usage: whitelist.sh $CMD <player>" >&2
    return 1
  fi
  case "$PLAYER" in
    *[\`\"\$\\!]*)
      echo "error: player name contains a shell metacharacter; refusing." >&2
      return 1 ;;
  esac
}

# Java names are strict; anything else is treated as a Bedrock Gamertag
# (spaces, dots, length outside 3-16, ...). Vanilla `whitelist` cannot resolve
# a Bedrock Gamertag (Mojang lookup fails), Floodgate's `fwhitelist` must be
# used instead — it writes to the same whitelist.json.
is_java_name() {
  [[ "$1" =~ ^[A-Za-z0-9_]{3,16}$ ]]
}

# True when the Floodgate list is primary: explicit --bedrock, or
# auto-detect (anything that is not a strict Java name). Explicit --java
# forces vanilla. The flag exists because a Bedrock Gamertag like "Steve123"
# is indistinguishable from a Java name — auto-detect would send it down the
# wrong command and Paper would answer "That player does not exist".
use_fwhitelist() {
  case "$MODE" in
    bedrock) return 0 ;;
    java) return 1 ;;
    *) ! is_java_name "$PLAYER" ;;
  esac
}

# Floodgate name for fwhitelist: the "." prefix is Floodgate's display/exec
# convention, never part of the Gamertag — strip one leading dot so both
# `Steve Gamer` and `.Steve_Gamer` work on the CLI.
fw_name() {
  printf '%s' "$1" | sed 's/^\.//'
}

# Quote a console target when it contains spaces (Paper/Floodgate accept
# double quotes on the console line).
cq() {
  case "$1" in
    *" "*) printf '"%s"' "$1" ;;
    *) printf '%s' "$1" ;;
  esac
}

# offline_uuid <name> — Mojang offline UUID (OfflinePlayer:<name>, v3).
# Paper en online-mode=false autentica con este UUID, pero `whitelist add`
# siempre resuelve el premium via Mojang. Sin esto, add/remove "pasan" pero
# el jugador sigue fuera de la whitelist (mismo sintoma que somerice__).
offline_uuid() {
  python3 -c 'import hashlib,sys,uuid; n=sys.argv[1]; h=hashlib.md5(("OfflinePlayer:"+n).encode()).digest(); b=bytearray(h); b[6]=(b[6]&0x0f)|0x30; b[8]=(b[8]&0x3f)|0x80; print(uuid.UUID(bytes=bytes(b)))' "$1"
}

# fix_offline_uuid — tras `whitelist add`, reescribe el entry con el UUID
# offline y recarga. Solo Java + ONLINE_MODE=off; Bedrock (fwhitelist) intacto.
fix_offline_uuid() { # <player>
  local player="$1" uuid json
  case "${ONLINE_MODE:-off}" in
    off|false|FALSE|OFF|False|0) ;;
    *) return 0 ;;
  esac
  uuid="$(offline_uuid "$player")" || return 1
  json="$(ssh_remote "cat '$REMOTE_DIR/whitelist.json'" 2>/dev/null)" || return 1
  json="$(printf '%s' "$json" | PLAYER="$player" UUID="$uuid" python3 -c 'import json,os,sys; d=json.load(sys.stdin); p=os.environ["PLAYER"].lower(); u=os.environ["UUID"]; [e.__setitem__("uuid",u) for e in d if e.get("name","").lower()==p]; print(json.dumps(d,indent=2))')" || return 1
  printf '%s' "$json" | ssh_remote "cat > '$REMOTE_DIR/whitelist.json'" || return 1
  out="$(cmd_send "whitelist reload" 2>/dev/null)" || return 1
  echo "Fixed offline UUID $uuid for '$player' (online-mode=off)."
}

# Online-name candidates for kick: Java joins as-is; Bedrock joins with the
# Floodgate "." prefix (spaces become "_" when replace-spaces is on, stay a
# space when off — try every variant, kick is best-effort).
kick_candidates() {
  local p="$1" u
  printf '%s\n' "$p"
  printf '.%s\n' "$p"
  u="$(printf '%s' "$p" | tr ' ' '_')"
  if [ "$u" != "$p" ]; then printf '.%s\n' "$u"; fi
}

console_cmd() {
  local fw
  case "$CMD" in
    add)
      check_player || return 1
      if use_fwhitelist; then
        fw="$(fw_name "$PLAYER")"
        [ -n "$fw" ] || { echo "error: invalid player name." >&2; return 1; }
        echo "fwhitelist add $(cq "$fw")"
      else echo "whitelist add $(cq "$PLAYER")"; fi ;;
    remove)
      check_player || return 1
      if use_fwhitelist; then
        fw="$(fw_name "$PLAYER")"
        [ -n "$fw" ] || { echo "error: invalid player name." >&2; return 1; }
        echo "fwhitelist remove $(cq "$fw")"
      else echo "whitelist remove $(cq "$PLAYER")"; fi ;;
    list) echo "whitelist list" ;;
    reload) echo "whitelist reload" ;;
    on) echo "whitelist on" ;;
    off) echo "whitelist off" ;;
    *) echo "error: unknown command '$CMD' (want add|remove|list|reload|on|off)." >&2; usage >&2; return 1 ;;
  esac
}

# Alternate remove command (the other list). Remove must clear whichever list
# holds the entry: vanilla for Java, Floodgate's for Bedrock — but a name can
# sit in either (e.g. added with the wrong command before), so try both.
alt_remove_cmd() {
  if use_fwhitelist; then echo "whitelist remove $(cq "$PLAYER")"
  else echo "fwhitelist remove $(cq "$(fw_name "$PLAYER")")"; fi
}

cmd_send() { # <console-line> — guard session, send keys, show console tail
  local line="$1" esc
  # Single-quote the console line for the remote shell so embedded double
  # quotes (Bedrock "Name With Space") survive intact.
  esc="$(printf '%s' "$line" | sed "s/'/'\\\\''/g")"
  require_session || return 3
  ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' '$esc' C-m; sleep 2; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -30"
}

require_session() { # fail fast if the instance is down
  local hint="start"
  case "$REMOTE_DIR" in *creative*) hint="creative:start" ;; esac
  ssh_remote "tmux has-session -t '=$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1 || {
    echo "error: tmux session '$TMUX_SESSION' is not running (instance ${REMOTE_DIR##*/}). Start it first: mise run $hint" >&2
    return 3
  }
}

is_listed() { # <player> — true if Paper's whitelist holds the name
  # Console fallback only (see is_listed_disk): greps the whole pane, so chat
  # or join lines mentioning the name can false-positive on a busy server.
  # NOTE: only `whitelist list` is queried — this Floodgate build supports
  # just `fwhitelist add|remove` (`fwhitelist list` answers "Invalid command
  # syntax"). Bedrock entries show with the Floodgate "." prefix in the
  # vanilla list, so match the raw name, the dot-prefixed name, and the
  # dot+underscores variant.
  local player="$1" out u esc_pat
  u="$(printf '%s' "$player" | tr ' ' '_')"
  esc_pat="$(printf '%s\n.%s\n.%s\n' "$player" "$player" "$u" | sed 's/[][\\.^$*+?{}()|]/\\&/g' | paste -sd'|' -)"
  out="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' 'whitelist list' C-m; sleep 2; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -30" 2>/dev/null)" || return 1
  echo "$out" | grep -qiE "(^|[:,] )($esc_pat)([, ]|$)"
}

is_listed_disk() { # <player> — true if remote whitelist.json names the player
  # Primary membership check for remove: reads Paper's file directly, so chat
  # or join noise on the console can never false-positive. Matches the raw
  # name plus Floodgate's dot-prefixed / underscore variants, case-insensitively.
  # Returns 0 listed, 1 absent, 2 unknown (file unreadable → caller falls back
  # to the console check).
  local player="$1" json u cand
  json="$(ssh_remote "cat '$REMOTE_DIR/whitelist.json'" 2>/dev/null)" || return 2
  [ -n "$(printf '%s' "$json" | tr -d '[:space:]')" ] || return 2
  u="$(printf '%s' "$player" | tr ' ' '_')"
  for cand in "$player" ".$player" ".$u"; do
    if printf '%s' "$json" | grep -qiF "\"$cand\""; then return 0; fi
  done
  return 1
}

show_tail() { # <pane> — print only the reply lines, not raw server logs
  # The captured pane mixes the command answer with unrelated server logs
  # (chat, joins, plugins). Show lines mentioning the outcome; fall back to
  # a raw tail when nothing matches (e.g. an unexpected reply format).
  local pane="$1" rel
  rel="$(printf '%s' "$pane" | grep -iE "whitelist|whitelisted|kicked|deop|op |error|invalid|syntax|exception|no longer" | tail -n 6)"
  if [ -n "$rel" ]; then printf '%s\n' "$rel"; else printf '%s\n' "$pane" | tail -n 3; fi
}

show_list_block() { # <pane> — print just the whitelist-list answer block
  # Paper answers `whitelist list` with "There are N whitelisted players: ..."
  # (wrapped across pane lines on narrow terminals), followed by fresh server
  # logs. Print from the last answer header to the next log line, so `list`
  # shows the list instead of 30 lines of console scroll.
  local pane="$1" block
  block="$(printf '%s' "$pane" | awk '
    /[Ww]hitelisted player/ { block=""; inblock=1; count=0 }
    inblock {
      if (count > 0 && ($0 ~ /^\[[0-9][0-9]:/ || $0 ~ /^>/)) { inblock=0; next }
      block = block $0 "\n"; count++
      if (count > 20) inblock=0
    }
    END { printf "%s", block }')"
  if [ -n "$block" ]; then printf '%s' "$block"; else show_tail "$pane"; fi
}

disk_state() { # echoes: 1 listed | 0 absent | -1 unknown (file unreadable)
  # Wraps is_listed_disk's 0/1/2 codes into printable state so callers stay
  # a single substitution (safe under `set -e`; no inline `$?` juggling).
  if is_listed_disk "$1"; then
    echo 1
  elif [ "$?" -eq 1 ]; then
    echo 0
  else
    echo -1
  fi
}

report_absent() { # clean "nothing to remove" exit: deop + kick still apply
  # A player can be online (or op) without a whitelist entry; revoking means
  # closing those doors too, even when there was nothing to delete.
  echo "'$PLAYER' is not on the whitelist of instance ${REMOTE_DIR##*/}; nothing to remove."
  if strip_op_if_present >/dev/null 2>&1; then
    echo "Removed operator privileges (ops bypass the whitelist)."
  fi
  if kick_online >/dev/null 2>&1; then
    echo "Kicked their online session (was playing without a whitelist entry)."
  fi
  exit 0
}

kick_online() { # <player> — best-effort kick of every online-name variant
  # Never fails the caller: offline players, unknown names and Floodgate
  # replying with an error are all fine — removal already happened.
  local cand line out kicked=1
  while IFS= read -r cand; do
    [ -n "$cand" ] || continue
    line="kick $(cq "$cand") You are no longer whitelisted"
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION': $line)"
      continue
    fi
    out="$(cmd_send "$line" 2>/dev/null)" || continue
    if echo "$out" | grep -qiE "kicked|ha sido expulsado|has been kicked"; then
      show_tail "$out"
      kicked=0
    fi
  done <<EOF
$(kick_candidates "$PLAYER")
EOF
  return $kicked
}

strip_op_if_present() { # best-effort deop: ops bypass the whitelist entirely
  # (and can /whitelist add themselves back or /whitelist off), so a revoke
  # that leaves op behind does not block rejoin. Never fails the caller.
  local json u cand line out
  json="$(ssh_remote "cat '$REMOTE_DIR/ops.json'" 2>/dev/null)" || return 1
  u="$(printf '%s' "$PLAYER" | tr ' ' '_')"
  for cand in "$PLAYER" ".$PLAYER" ".$u"; do
    if printf '%s' "$json" | grep -qiF "\"$cand\""; then
      line="deop $(cq "$cand")"
      if [ "$DRY_RUN" = "1" ]; then
        echo "(dry-run: would send to tmux '$TMUX_SESSION': $line)"
        return 0
      fi
      out="$(cmd_send "$line" 2>/dev/null)" || return 1
      show_tail "$out"
      return 0
    fi
  done
  return 1
}

case "$CMD" in
  remove)
    # Paper 26.3 NPEs (caught, harmless but noisy) when removing a name that
    # is not listed — check first and report cleanly instead. Vanilla
    # `whitelist remove` never kicks, so always follow with a best-effort kick:
    # otherwise the player keeps playing until they disconnect, and rejoin
    # stays allowed on a stale session. Bedrock entries live behind
    # `fwhitelist`, so clear both lists (a name can sit in either when it was
    # added with the wrong command before).
    line="$(console_cmd)" || exit 1
    alt="$(alt_remove_cmd)"
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would check whitelist.json + list, then send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line ; then: $alt ; then deop check + kick online variants)"
      kick_online || true
      exit 0
    fi
    require_session || exit 3
    # Primary check reads whitelist.json directly (no console-noise false
    # positives); console list is only a fallback when the file is unreadable.
    disk_listed="$(disk_state "$PLAYER")"
    if [ "$disk_listed" = "0" ]; then
      report_absent
    elif [ "$disk_listed" = "-1" ] && ! is_listed "$PLAYER"; then
      report_absent
    fi
    out="$(cmd_send "$line")"
    show_tail "$out"
    out2="$(cmd_send "$alt")"
    show_tail "$out2"
    combined="$out $out2"
    if echo "$combined" | grep -qiE "Removed .+ from the whitelist|has been removed"; then
      removed=0
    elif echo "$combined" | grep -qiE "is not whitelisted|was not on the whitelist|nothing has changed"; then
      # Paper/Floodgate both report "not listed" instead of removing: the
      # pre-check matched console noise (chat/join lines), the entry itself
      # was never there. Clean exit, still deop + kick when applicable.
      report_absent
    elif [ "$disk_listed" = "1" ] && ! is_listed_disk "$PLAYER"; then
      # Confirmation scrolled out on a busy console, but the entry is gone.
      removed=0
    elif [ "$disk_listed" = "-1" ] && ! is_listed "$PLAYER"; then
      removed=0
    else
      removed=1
    fi
    if kick_online >/dev/null 2>&1; then
      kicked_msg=" + kicked online session"
    else
      kicked_msg=" (not online)"
    fi
    if strip_op_if_present >/dev/null 2>&1; then
      deop_msg=" + removed operator privileges"
    else
      deop_msg=""
    fi
    if [ "$removed" = "0" ]; then
      echo "Removed '$PLAYER' from the whitelist of instance ${REMOTE_DIR##*/}$kicked_msg$deop_msg."
      exit 0
    else
      echo "error: game did not confirm removal (see tail above)" >&2
      exit 1
    fi ;;
  add)
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line)"
      if ! use_fwhitelist; then
        case "${ONLINE_MODE:-off}" in
          off|false|FALSE|OFF|False|0) echo "(dry-run: would fix offline UUID for '$PLAYER' + whitelist reload)" ;;
        esac
      fi
      exit 0
    fi
    require_session || exit 3
    out="$(cmd_send "$line")"
    show_tail "$out"
    if echo "$out" | grep -qiE "Added .+ to the whitelist|already whitelisted|is already whitelisted|has been added to the whitelist"; then
      if ! use_fwhitelist; then fix_offline_uuid "$PLAYER" || exit 1; fi
      exit 0
    elif use_fwhitelist && [ -n "$(echo "$out" | tr -d '[:space:]')" ] \
      && ! echo "$out" | grep -qiE "error|unable|could not|unexpected|fail|invalid|usage|does not exist|incorrect argument|nothing has changed|not on the whitelist"; then
      # Floodgate confirms Bedrock adds with unstable text (see applier.py):
      # non-error output means the entry landed.
      exit 0
    else
      echo "error: game did not confirm (unknown player?)" >&2
      exit 1
    fi ;;
  list)
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: whitelist list)"
      exit 0
    fi
    require_session || exit 3
    # NOTE: no `fwhitelist list` — this Floodgate build only knows add|remove
    # (anything else prints "Invalid command syntax"). Bedrock entries appear
    # in the vanilla list with the "." prefix anyway. The pane is filtered to
    # the answer block so busy-server logs don't drown the list.
    pane="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' 'whitelist list' C-m; sleep 2; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -40")"
    show_list_block "$pane" ;;
  reload|on|off)
    line="$(console_cmd)" || exit 1
    if [ "$DRY_RUN" = "1" ]; then
      echo "(dry-run: would send to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST: $line)"
      exit 0
    fi
    cmd_send "$line" ;;
  --help|-h|help|'') usage; exit 0 ;;
  *) echo "error: unknown command '$CMD'." >&2; usage >&2; exit 1 ;;
esac
