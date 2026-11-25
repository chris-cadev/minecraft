#!/usr/bin/env bash
# provision: create $REMOTE_DIR on labserv001, sync helper scripts, preflight
# Java 21+ / tmux / rsync with install hints. Fails fast with actionable errors.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

echo "provisioning $LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR ..."
ssh_remote "mkdir -p '$REMOTE_DIR/scripts' '$REMOTE_DIR/.tunnel'"

# Sync helper scripts so remote run.sh exists before first start.
if ! command -v rsync >/dev/null 2>&1; then
  echo "error: rsync not found locally. Install rsync and retry." >&2
  exit 1
fi
RSYNC_KEY="$SSH_KEY"
case "$RSYNC_KEY" in "~/"*) RSYNC_KEY="$HOME/${RSYNC_KEY#~/}" ;; "~") RSYNC_KEY="$HOME" ;; esac
rsync -avz -e "ssh -p $LABSERV_PORT -i $RSYNC_KEY -o BatchMode=yes" \
  "$SCRIPT_DIR/" "$LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR/scripts/"
ssh_remote "chmod +x '$REMOTE_DIR/scripts/'*.sh"

echo "--- preflight on labserv001 ---"
FAIL=0
if ssh_remote "command -v java >/dev/null && java -version 2>&1 | grep -qE 'version \"(2[1-9]|[3-9][0-9])'"; then
  echo "java: OK ($(ssh_remote 'command -v java') $(ssh_remote 'java -version 2>&1 | head -1'))"
  echo "note: MC 1.21.x needs Java 21+, MC 26.x needs Java 25+ (checked per-version at start)"
else
  echo "java: MISSING or <21 on labserv001 (checked with mise shims on PATH)." >&2
  if ssh_remote "command -v mise >/dev/null 2>&1"; then
    echo "remote mise tools: $(ssh_remote 'mise ls 2>/dev/null | tr \"\\n\" \" \"' || true)" >&2
    echo "hint: install a JRE on labserv001 with: mise use -g java@25  (or java@21 for 1.21.x)" >&2
  else
    echo "hint: sudo apt install openjdk-25-jre-headless (or 21 for 1.21.x)" >&2
  fi
  FAIL=1
fi
if ssh_remote "command -v tmux >/dev/null"; then
  echo "tmux: OK ($(ssh_remote 'tmux -V'))"
else
  echo "tmux: MISSING. Install: sudo apt install tmux" >&2
  FAIL=1
fi
if ssh_remote "command -v rsync >/dev/null"; then
  echo "rsync: OK"
else
  echo "rsync: MISSING on remote. Install: sudo apt install rsync" >&2
  FAIL=1
fi
if [ "$FAIL" -ne 0 ]; then
  echo "provision FAILED preflight — fix the items above and rerun." >&2
  exit 1
fi
echo "provision OK: $REMOTE_DIR ready. Next: set EULA=true in .env, then: mise run deploy"
