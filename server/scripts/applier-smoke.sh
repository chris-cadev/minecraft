#!/usr/bin/env bash
# Smoke test for the whitelist applier on labserv001 (whitelist-applier change).
# Token comes from $REMOTE_DIR/.applier/token (0600 file), never argv/env.
# Usage (on labserv001): bash ~/services/minecraft/scripts/applier-smoke.sh
# Expected: 401, 401, 400, 400, applied/200, removed, instance-down/200.
set -euo pipefail
REMOTE_DIR="${REMOTE_DIR:-$HOME/services/minecraft}"
PORT="${APPLIER_PORT:-18080}"
TOKEN="$(cat "$REMOTE_DIR/.applier/token")"
BASE="http://127.0.0.1:$PORT"

post() { # <json> [token]; prints body
  local json="$1" tok="${2:-$TOKEN}"
  curl -s -X POST "$BASE/apply" -H "Authorization: Bearer $tok" -d "$json"
  echo
}

echo "== applier smoke ($BASE) =="
echo -n "sin token (401):      "; curl -s -o /dev/null -w "%{http_code}\n" -X POST "$BASE/apply" -d '{"instance":"survival","player":"Lucia_7"}'
echo -n "mal token (401):      "; post '{"instance":"survival","player":"Lucia_7"}' "incorrecto"
echo -n "instancia mala (400): "; post '{"instance":"nether","player":"Lucia_7"}'
echo -n "inyeccion (400):      "; post '{"instance":"survival","player":"a;id"}'
echo -n "applied (200):        "; post '{"instance":"survival","player":"Notch"}'
tmux send-keys -t =minecraft: "whitelist remove Notch" Enter
echo "limpieza: whitelist remove Notch enviado"

echo -n "instance-down (200):  "
printf 'fake=tmux-no-existe-xyz\n' > /tmp/applier-fake.map
printf 'fake=19999\n' > /tmp/applier-fake-rcon.map
printf 'fake=%s\n' "$(openssl rand -hex 32)" > /tmp/applier-fake-rcon.env
chmod 600 /tmp/applier-fake-rcon.env
RCON_MAP=/tmp/applier-fake-rcon.map APPLIER_RCON_ENV=/tmp/applier-fake-rcon.env APPLIER_TOKEN="$TOKEN" APPLIER_PORT=18081 \
  nohup python3 "$REMOTE_DIR/scripts/applier.py" >/tmp/applier-fake.log 2>&1 &
FAKE_PID=$!
sleep 2
curl -s -X POST "http://127.0.0.1:18081/apply" -H "Authorization: Bearer $TOKEN" \
  -d '{"instance":"fake","player":"Lucia_7"}'
echo
kill "$FAKE_PID" 2>/dev/null || true
rm -f /tmp/applier-fake.map /tmp/applier-fake-rcon.map /tmp/applier-fake-rcon.env /tmp/applier-fake.log
echo "--- fin smoke (todo verde = applied + instance-down correctos arriba) ---"
