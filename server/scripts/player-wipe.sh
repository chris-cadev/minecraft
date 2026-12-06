#!/usr/bin/env bash
# player-wipe: reset a player as-new (inventory/position/stats/advancements +
# AuthMe password), keeping the whitelist so they can rejoin and /register again.
# Usage: player-wipe.sh <player> [--remove-whitelist] [--dry-run] [--help]
# Runs locally; acts on the instance over SSH (no restart, files + console only).
# Instance-aware: REMOTE_DIR/TMUX_SESSION select survival vs creative
# (creative:* twins export them inline, same as whitelist.sh).
# Backup: every deleted file + the AuthMe row are copied to
# $REMOTE_DIR/backup-wipe-<player>-<timestamp>/ before removal.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

usage() {
  cat <<EOF
Usage: player-wipe.sh <player> [--remove-whitelist] [--dry-run] [--help]

Env: REMOTE_DIR TMUX_SESSION (instance)

  <player>              Java name or Bedrock Gamertag (dot prefix optional)
  --remove-whitelist    also remove from whitelist.json (default: keep, so the
                        player can rejoin as-new and /register again)
  --dry-run             show what would be done without touching the server
EOF
}

DRY_RUN=0
REMOVE_WL=0
PLAYER=""
for arg in "$@"; do
  case "$arg" in
    --help|-h) usage; exit 0 ;;
    --dry-run) DRY_RUN=1 ;;
    --remove-whitelist) REMOVE_WL=1 ;;
    --*) echo "error: unknown flag '$arg' (usage: player-wipe.sh <player> [--remove-whitelist] [--dry-run])." >&2; exit 1 ;;
    *) if [ -n "$PLAYER" ]; then echo "error: only one player at a time (got '$PLAYER' and '$arg')." >&2; exit 1; fi
       PLAYER="$arg" ;;
  esac
done
if [ -z "$PLAYER" ]; then usage; exit 1; fi
case "$PLAYER" in
  *[\`\"\$\\!]*)
    echo "error: player name contains a shell metacharacter; refusing." >&2
    exit 1 ;;
esac
# Floodgate display convention: one leading dot is never part of the Gamertag.
NAME="$(printf '%s' "$PLAYER" | sed 's/^\.//')"
LOWER="$(printf '%s' "$NAME" | tr '[:upper:]' '[:lower:]')"

require_session() {
  local hint="start"
  case "$REMOTE_DIR" in *creative*) hint="creative:start" ;; esac
  ssh_remote "tmux has-session -t '=$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1 || {
    echo "error: tmux session '$TMUX_SESSION' is not running (instance ${REMOTE_DIR##*/}). Start it first: mise run $hint" >&2
    exit 3
  }
}

cmd_send() { # <console-line> — guard session, send keys, show console tail
  local line="$1" esc
  esc="$(printf '%s' "$line" | sed "s/'/'\\\\''/g")"
  require_session || return 3
  ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' '$esc' C-m; sleep 3; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -12"
}

# offline_uuid <name> — Mojang offline UUID (OfflinePlayer:<name>, v3).
# Matches Paper in online-mode=false (same helper as whitelist.sh).
offline_uuid() {
  python3 -c 'import hashlib,sys,uuid; n=sys.argv[1]; h=hashlib.md5(("OfflinePlayer:"+n).encode()).digest(); b=bytearray(h); b[6]=(b[6]&0x0f)|0x30; b[8]=(b[8]&0x3f)|0x80; print(uuid.UUID(bytes=bytes(b)))' "$1"
}

# Resolve the data UUID: prefer the whitelisted uuid for the name
# (covers premium-resolved entries), else the offline uuid Paper uses.
resolve_uuid() {
  local json uuid
  json="$(ssh_remote "cat '$REMOTE_DIR/whitelist.json' 2>/dev/null")" || true
  uuid="$(printf '%s' "$json" | LOWER="$LOWER" python3 -c '
import json,sys,os
try: data = json.loads(sys.stdin.read() or "[]")
except Exception: data = []
want = os.environ["LOWER"]
for e in data:
    if str(e.get("name","")).lower() == want and e.get("uuid"):
        print(e["uuid"]); break
' 2>/dev/null)" || true
  if [ -n "${uuid:-}" ]; then printf '%s' "$uuid"; else offline_uuid "$NAME"; fi
}

UUID="$(resolve_uuid)"
echo "player: $NAME  uuid: $UUID  instance: ${REMOTE_DIR##*/}"

if [ "$DRY_RUN" = "1" ]; then
  echo "(dry-run: would kick '$NAME', backup + delete playerdata/stats/advancements + skins cache for $UUID, 'authme unregister $NAME'$([ "$REMOVE_WL" = "1" ] && echo " + whitelist remove (both lists)"))"
  exit 0
fi
require_session || exit 3

echo "--- kick (best-effort, player may be offline) ---"
out="$(cmd_send "kick \"$NAME\" Reseteo de cuenta en curso" 2>/dev/null)" || true
echo "$out" | grep -iE "kicked|no player|was found|expuls|has been kicked" | tail -n 3 || true

echo "--- backup + delete player files ---"
ssh_remote "BK='$REMOTE_DIR/backup-wipe-$NAME-$(date +%Y%m%d-%H%M%S)'; mkdir -p \"\$BK\"; echo \"backup dir: \$BK\"; for f in 'world/players/data/$UUID.dat' 'world/players/data/$UUID.dat_old' 'world/players/stats/$UUID.json' 'world/players/advancements/$UUID.json' 'plugins/SkinsRestorer/cache/$NAME.mojangcache'; do if [ -f '$REMOTE_DIR/'\"\$f\" ]; then cp -p '$REMOTE_DIR/'\"\$f\" \"\$BK/\" && echo \"BK \$f\"; else echo \"MISS \$f\"; fi; done; sqlite3 '$REMOTE_DIR/plugins/AuthMe/authme.db' \"SELECT * FROM authme WHERE username='$NAME';\" > \"\$BK/authme-row.txt\" 2>/dev/null || echo '(no AuthMe row or no sqlite3)'; cut -c1-120 \"\$BK/authme-row.txt\"; rm -f '$REMOTE_DIR/world/players/data/$UUID.dat' '$REMOTE_DIR/world/players/data/$UUID.dat_old' '$REMOTE_DIR/world/players/stats/$UUID.json' '$REMOTE_DIR/world/players/advancements/$UUID.json' '$REMOTE_DIR/plugins/SkinsRestorer/cache/$NAME.mojangcache'; echo 'deleted above MISS/BK files (BK copies kept)'"

echo "--- AuthMe unregister (frees the name for a fresh /register) ---"
out="$(cmd_send "authme unregister $NAME" 2>/dev/null)" || true
echo "$out" | grep -iE "authme|unregistered|not registered|no .* player|desregist" | tail -n 4 || true

if [ "$REMOVE_WL" = "1" ]; then
  echo "--- whitelist remove (both lists) ---"
  out="$(cmd_send "whitelist remove \"$NAME\"" 2>/dev/null)" || true
  echo "$out" | grep -iE "whitelist|removed|not whitelisted|nothing" | tail -n 3 || true
  out="$(cmd_send "fwhitelist remove \"$NAME\"" 2>/dev/null)" || true
  echo "$out" | grep -iE "whitelist|removed|invalid|syntax|nothing" | tail -n 3 || true
else
  echo "--- whitelist kept (player can rejoin as-new) ---"
fi

echo "--- verify ---"
ssh_remote "bash -c 'for f in \"$REMOTE_DIR/world/players/data/$UUID.dat\" \"$REMOTE_DIR/world/players/stats/$UUID.json\" \"$REMOTE_DIR/world/players/advancements/$UUID.json\"; do [ -e \"\$f\" ] && echo \"STILL THERE: \$f\" || echo \"gone: \$f\"; done'; sqlite3 '$REMOTE_DIR/plugins/AuthMe/authme.db' \"SELECT count(*) FROM authme WHERE username='$NAME';\" 2>/dev/null || echo '(sqlite3 unavailable)'"
echo "wipe OK: $NAME ($UUID) reset as-new on ${REMOTE_DIR##*/}."
