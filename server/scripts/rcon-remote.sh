#!/usr/bin/env bash
# rcon-remote: runs ON labserv001. Reads the RCON password from stdin,
# updates server.properties + merges the applier store. No secrets on argv.
# Usage: printf '%s' "$PASS" | bash rcon-remote.sh <instance> <port> <store> <remote-dir>
set -euo pipefail
INSTANCE="${1:?instance required}"
PORT="${2:?port required}"
STORE="${3:?store path required}"
RDIR="${4:?remote dir required}"

PASS="$(cat)"
echo "$PASS" | grep -Eq '^[0-9a-f]{64}$' || { echo "error: RCON password must be 64 hex chars" >&2; exit 1; }

cd "$RDIR" || exit 1
PROP=server.properties
[ -f "$PROP" ] || { echo "error: $PROP missing (run provision/start first)" >&2; exit 1; }
cp "$PROP" "$PROP.bak.$(date +%s)"
set_prop() {
  local key="$1" val="$2"
  if grep -q "^${key}=" "$PROP"; then
    sed -i "s|^${key}=.*|${key}=${val}|" "$PROP"
  else
    printf '%s=%s\n' "$key" "$val" >> "$PROP"
  fi
}
set_prop enable-rcon true
set_prop rcon.port "$PORT"
set_prop rcon.password "$PASS"
echo "--- verifica (password oculto) ---"
grep -E '^(enable-rcon|rcon\.port)=' "$PROP"
echo "rcon.password=<oculto, 64 hex verificado>"
echo "server.properties updated (backup kept)"

mkdir -p "$(dirname "$STORE")"
touch "$STORE"
grep -v "^${INSTANCE}=" "$STORE" > "$STORE.tmp" || true
printf '%s=%s\n' "$INSTANCE" "$PASS" >> "$STORE.tmp"
mv "$STORE.tmp" "$STORE"
chmod 600 "$STORE"
echo "applier store updated: $STORE ($(stat -c %a "$STORE") perms)"
