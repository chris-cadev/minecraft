#!/usr/bin/env bash
# monthly-archive.sh — monthly local archive of the survival world ONLY.
#
# Runs on THIS machine (dev), pulls the newest Backuper local zip from
# labserv001 (forcing a fresh one first) and keeps only world/ in
# archive/worlds/YYYY-MM-world.zip, plus a JSON sidecar + archive.log
# so there is a traceable history of the server over time.
#
# Scheduled by ~/.config/systemd/user/mc-world-archive.timer; also available
# as `mise run archive:monthly`. See docs/RUNBOOK.md (World backups).
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"

ARCHIVE_DIR="$REPO_ROOT/archive/worlds"
TMP_DIR="$ARCHIVE_DIR/.tmp"
LOG_FILE="$ARCHIVE_DIR/archive.log"
MONTH="$(date +%Y-%m)"
FORCE=false

for arg in "$@"; do
  case "$arg" in
    --month=*) MONTH="${arg#--month=}" ;;
    --force) FORCE=true ;;
    *) echo "usage: monthly-archive.sh [--month=YYYY-MM] [--force]" >&2; exit 1 ;;
  esac
done
if [[ ! "$MONTH" =~ ^[0-9]{4}-(0[1-9]|1[0-2])$ ]]; then
  echo "error: invalid month '$MONTH' (expected YYYY-MM)" >&2
  exit 1
fi

FINAL="$ARCHIVE_DIR/${MONTH}-world.zip"
META="$ARCHIVE_DIR/${MONTH}-world.json"
if [ -f "$FINAL" ] && [ "$FORCE" = false ]; then
  echo "archive already exists: $FINAL (use --force to replace)"
  exit 0
fi

require_remote_vars
for tool in ssh rsync zip unzip sha256sum; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "error: '$tool' not found locally." >&2
    exit 1
  fi
done

RSYNC_KEY="$SSH_KEY"
case "$RSYNC_KEY" in "~/"*) RSYNC_KEY="$HOME/${RSYNC_KEY:2}" ;; "~") RSYNC_KEY="$HOME" ;; esac
if [ ! -f "$RSYNC_KEY" ]; then
  echo "error: SSH_KEY '$SSH_KEY' not found." >&2
  exit 1
fi

BACKUP_DIR="$REMOTE_DIR/plugins/Backuper/Backups"
sh_quote() { printf "'%s'" "${1//\'/\'\\\'\'}"; }

mkdir -p "$ARCHIVE_DIR"
trap 'rm -rf "$TMP_DIR"' EXIT
rm -rf "$TMP_DIR"
mkdir -p "$TMP_DIR"

echo "[$MONTH] requesting fresh Backuper zip on $LABSERV_USER@$LABSERV_HOST ($TMUX_SESSION) ..."
ssh_remote "tmux has-session -t '$TMUX_SESSION' 2>/dev/null || { echo 'error: tmux session' '$TMUX_SESSION' 'not running on labserv001' >&2; exit 1; }"
START_TS="$(ssh_remote 'date +%s')"
ssh_remote "tmux send-keys -t '$TMUX_SESSION' 'backuper backup local' C-m"

# Wait for a zip newer than the trigger (Backuper runs async).
LATEST=""
for _ in $(seq 1 36); do
  # Backuper writes "<ts> in progress.zip" first and renames on completion;
  # only accept the final filename format.
  LATEST="$(ssh_remote "find $(sh_quote "$BACKUP_DIR") -maxdepth 1 -name '[0-9][0-9]-[0-9][0-9]-[0-9][0-9][0-9][0-9] [0-9][0-9]-[0-9][0-9]-[0-9][0-9].zip' -newermt '@$((START_TS - 2))' -printf '%T@ %f\n' 2>/dev/null | sort -rn | head -1 | cut -d' ' -f2-")"
  if [ -n "$LATEST" ]; then
    # Give Backuper a moment to finish flushing the zip before transferring.
    sleep 5
    break
  fi
  sleep 5
done
if [ -z "$LATEST" ]; then
  echo "error: no new Backuper zip appeared within 180s (is Backuper loaded / server alive?)" >&2
  exit 1
fi

REMOTE_ZIP="$BACKUP_DIR/$LATEST"
SOURCE_MTIME="$(ssh_remote "stat -c %y $(sh_quote "$REMOTE_ZIP")")"
echo "[$MONTH] source: $LATEST ($SOURCE_MTIME)"

# Transfer + verify integrity (retry if Backuper was still writing).
# -s (--protect-args) handles spaces in the remote filename without shell quoting.
RSYNC_OPTS=(-az -s --partial -e "ssh -p $LABSERV_PORT -i $RSYNC_KEY -o BatchMode=yes -o ConnectTimeout=10")
for attempt in 1 2 3; do
  rsync "${RSYNC_OPTS[@]}" "$LABSERV_USER@$LABSERV_HOST:$REMOTE_ZIP" "$TMP_DIR/source.zip"
  if unzip -tq "$TMP_DIR/source.zip" >/dev/null 2>&1; then
    break
  fi
  if [ "$attempt" -eq 3 ]; then
    echo "error: downloaded zip '$LATEST' failed integrity check" >&2
    exit 1
  fi
  echo "[$MONTH] zip still incomplete, retrying download ($attempt/3) ..."
  sleep 5
done

# Keep ONLY world/ (state files, plugins, configs and logs stay out).
rm -rf "$TMP_DIR/stage"
mkdir -p "$TMP_DIR/stage"
unzip -q "$TMP_DIR/source.zip" 'world/*' -d "$TMP_DIR/stage"
if [ ! -f "$TMP_DIR/stage/world/level.dat" ]; then
  echo "error: 'world/level.dat' missing from '$LATEST'" >&2
  exit 1
fi

echo "[$MONTH] packing world/ only ..."
(cd "$TMP_DIR/stage" && zip -qr -6 "$TMP_DIR/final.zip" world)
mv "$TMP_DIR/final.zip" "$FINAL"

SHA="$(sha256sum "$FINAL" | cut -d' ' -f1)"
BYTES="$(stat -c%s "$FINAL")"
cat > "$META" <<EOF
{
  "month": "$MONTH",
  "archived_at": "$(date -Is)",
  "source_host": "$LABSERV_USER@$LABSERV_HOST",
  "source_backup": "$LATEST",
  "source_mtime": "$SOURCE_MTIME",
  "contents": "world/ only",
  "bytes": $BYTES,
  "sha256": "$SHA"
}
EOF
printf '%s\t%s\t%s\t%s\t%s\n' "$(date -Is)" "$MONTH" "$LATEST" "$BYTES" "$SHA" >> "$LOG_FILE"
echo "[$MONTH] done: $FINAL ($BYTES bytes, sha256 $SHA)"
