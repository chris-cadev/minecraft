#!/usr/bin/env bash
# rtp-range: aplica el rango RTP versionado (tune-rtp-range) a labserv001.
# Fuente de verdad: server/simpletp/rtp-range.yml (world: min 1000 / max 500000).
# Parchea SOLO rtp.worlds.world.{min-radius,max-radius} en
# plugins/SimpleTP/config.yml remoto, con respaldo timestamped, gate de
# worldborder (radio útil = borde/2 - 16 debe cubrir max-radius) y
# `simpletp reload` (sin restart). Idempotente.
# Usage: rtp-range.sh [--dry-run]
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

DRY_RUN=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --help|-h)
      echo "Usage: rtp-range.sh [--dry-run]"
      echo "Applies server/simpletp/rtp-range.yml to plugins/SimpleTP/config.yml on labserv001."
      exit 0 ;;
    *) echo "error: unknown argument '$arg' (usage: rtp-range.sh [--dry-run])" >&2; exit 1 ;;
  esac
done

FRAG="$REPO_ROOT/server/simpletp/rtp-range.yml"
[ -f "$FRAG" ] || { echo "error: fragment missing: $FRAG" >&2; exit 1; }
WANT_MIN="$(grep -E '^\s*min-radius:' "$FRAG" | head -1 | grep -oE '[0-9]+')"
WANT_MAX="$(grep -E '^\s*max-radius:' "$FRAG" | head -1 | grep -oE '[0-9]+')"
[ -n "${WANT_MIN:-}" ] && [ -n "${WANT_MAX:-}" ] || { echo "error: could not parse min/max from $FRAG" >&2; exit 1; }

REMOTE_CFG="$REMOTE_DIR/plugins/SimpleTP/config.yml"

if [ "$DRY_RUN" = 1 ]; then
  echo "(dry-run: would set rtp.worlds.world min-radius=$WANT_MIN max-radius=$WANT_MAX in $REMOTE_CFG on $LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR, gate on worldborder, then 'simpletp reload' + verify)"
  exit 0
fi

if ! ssh_remote "tmux has-session -t '=$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1; then
  echo "error: tmux session '$TMUX_SESSION' is not running. Start it first: mise run start" >&2
  exit 1
fi

# Gate: worldborder vigente debe cubrir max-radius (+ border-margin 16).
border_out="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' 'worldborder get' C-m; sleep 3; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -8")"
border_diam="$(printf '%s' "$border_out" | tr -d '\n' | grep -oE 'currently [0-9]+' | grep -oE '[0-9]+' | tail -1 || true)"
if [ -z "${border_diam:-}" ]; then
  echo "error: could not read worldborder from console." >&2
  printf '%s\n' "$border_out" | tail -6 >&2
  exit 1
fi
usable="$((border_diam / 2 - 16))"
echo "worldborder diameter=$border_diam (usable radius=$usable), want max-radius=$WANT_MAX"
if [ "$usable" -lt "$WANT_MAX" ]; then
  echo "error: worldborder too small (usable $usable < $WANT_MAX); refusing to apply." >&2
  exit 1
fi

ssh_remote "
  set -e
  f='$REMOTE_CFG'
  [ -f \"\$f\" ] || { echo \"error: \$f missing (SimpleTP never booted?)\" >&2; exit 1; }
  cp \"\$f\" \"\$f.bak.\$(date +%s)\"
  python3 - \"\$f\" '$WANT_MIN' '$WANT_MAX' <<'PYEOF'
import re, sys
path, want_min, want_max = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(path, encoding='utf-8').read().splitlines(keepends=True)
in_world, done_min, done_max = False, False, False
for i, line in enumerate(src):
    if re.match(r'^\s{4}world:\s*\$', line):
        in_world = True
        continue
    if in_world and re.match(r'^\s{4}\S', line):
        break
    if in_world:
        if re.match(r'^\s*min-radius:', line):
            src[i] = re.sub(r'min-radius:\s*\S+', 'min-radius: ' + want_min, line)
            done_min = True
        elif re.match(r'^\s*max-radius:', line):
            src[i] = re.sub(r'max-radius:\s*\S+', 'max-radius: ' + want_max, line)
            done_max = True
if not (done_min and done_max):
    sys.exit('world block keys not found')
open(path, 'w', encoding='utf-8').write(''.join(src))
PYEOF
  grep -nE 'min-radius|max-radius' \"\$f\" | head -6
"

# Reload + verificación de relectura.
reload_out="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' 'simpletp reload' C-m; sleep 4; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -12")"
printf '%s\n' "$reload_out" | tail -6
cfg_check="$(ssh_remote "sed -n '/^rtp:/,/^limits:/p' '$REMOTE_CFG' | grep -E 'min-radius|max-radius|enabled:|cooldown|avoid-water|max-attempts' | head -20")"
printf '%s\n' "$cfg_check"
if printf '%s' "$cfg_check" | grep -q "min-radius: $WANT_MIN" && printf '%s' "$cfg_check" | grep -q "max-radius: $WANT_MAX"; then
  echo "rtp-range: min=$WANT_MIN max=$WANT_MAX confirmed on survival (tmux '$TMUX_SESSION')."
else
  echo "error: remote config does not show the wanted range after reload." >&2
  exit 1
fi
