#!/usr/bin/env bash
# Remote PaperMC runtime entrypoint (runs ON labserv001).
# Local dry-run/verify path: run.sh --help | run.sh resolve --dry-run
# Remote lifecycle (executed via ssh by start/stop/restart/status/logs wrappers,
# or directly on the host, e.g. from cron @reboot):
#   run.sh {start|stop|restart|status|logs|resolve} [--dry-run]
#
# Layout: everything resolves under $REMOTE_DIR (default
# /home/chris/services/minecraft). Nothing hardcodes host paths.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
# Spanish in-game text (localize-server-ingame-text): defines
# ensure_localization + the ES_* wording. Sourced so it is available to
# do_start below and to anything else that runs on the host.
# shellcheck disable=SC1091
. "$SCRIPT_DIR/localize.sh"

usage() {
  cat <<EOF
Usage: run.sh [start|stop|restart|status|logs|resolve] [--dry-run] [--help]

Env (see .env.example): REMOTE_DIR MC_VERSION PAPER_BUILD
MC_MEMORY_MIN MC_MEMORY_MAX TMUX_SESSION EULA

  resolve [--dry-run]  print the Paper jar URL for MC_VERSION/PAPER_BUILD
  start   [--dry-run]  fetch jar (if needed), gate EULA, launch under tmux
  stop                graceful stop (say + stop, then kill on timeout)
  restart [--dry-run] stop then start
  status              tmux session + Java process liveness
  logs                last 100 tmux pane lines (attach: tmux attach -t \$TMUX_SESSION)
EOF
}

DRY_RUN=0
CMD="${1:-start}"
for arg in "$@"; do
  case "$arg" in
    --help|-h) usage; exit 0 ;;
    --dry-run) DRY_RUN=1 ;;
  esac
done
case "$CMD" in
  --dry-run) CMD="start" ;;
esac

SERVER_DIR="$REMOTE_DIR"
JAR_FILE="$SERVER_DIR/paper.jar"
VERSION_FILE="$SERVER_DIR/.paper-version"
EULA_FILE="$SERVER_DIR/eula.txt"

# Audit log (multi-operator box): who ran what, when. Append-only.
echo "$(date -Iseconds 2>/dev/null || date) ${USER:-?} $CMD tmux=$TMUX_SESSION" \
  >> "$(dirname "$SERVER_DIR")/ops.log" 2>/dev/null || true

require_java() {
  local minimum="${1:-21}"
  if ! command -v java >/dev/null 2>&1; then
    echo "error: java not found on remote. Install Java $minimum+ (e.g. sudo apt install openjdk-$minimum-jre-headless) and retry." >&2
    return 1
  fi
  local major
  major="$(java -version 2>&1 | grep -oE 'version "[0-9]+' | grep -oE '[0-9]+' | head -1 || true)"
  if [ -z "${major:-}" ] || [ "$major" -lt "$minimum" ]; then
    echo "error: Java $minimum+ is required for MC_VERSION=$MC_VERSION (found: ${major:-unknown})." >&2
    return 1
  fi
}

resolve_jar() {
  local info build jar url sha
  if ! info="$(paper_jar_info "$MC_VERSION" "$PAPER_BUILD")"; then
    return 1
  fi
  build="$(echo "$info" | cut -d' ' -f1)"
  jar="$(echo "$info" | cut -d' ' -f2)"
  url="$(echo "$info" | cut -d' ' -f3)"
  sha="$(echo "$info" | cut -d' ' -f4)"
  if [ "$DRY_RUN" = "1" ]; then
    echo "MC_VERSION=$MC_VERSION PAPER_BUILD=$PAPER_BUILD -> build $build ($jar)"
    echo "jar URL: $url"
    [ -n "$sha" ] && echo "sha256: $sha"
    # shellcheck disable=SC2086
    echo "java flags: java $(java_flags) -jar paper.jar nogui"
    echo "(dry-run: nothing downloaded, Java not started)"
    return 0
  fi
  mkdir -p "$SERVER_DIR"
  if [ -f "$VERSION_FILE" ] && [ "$(cat "$VERSION_FILE" 2>/dev/null)" = "$MC_VERSION/$build" ] && [ -f "$JAR_FILE" ]; then
    echo "paper.jar already at $MC_VERSION build $build"
    return 0
  fi
  echo "downloading Paper $MC_VERSION build $build ($jar) ..."
  curl -fsSL --max-time 300 -o "$JAR_FILE.tmp" "$url"
  if [ -n "$sha" ] && command -v sha256sum >/dev/null 2>&1; then
    echo "$sha  $JAR_FILE.tmp" | sha256sum -c - || {
      echo "error: sha256 mismatch for downloaded jar; refusing to install." >&2
      rm -f "$JAR_FILE.tmp"
      return 1
    }
  fi
  mv "$JAR_FILE.tmp" "$JAR_FILE"
  echo "$MC_VERSION/$build" > "$VERSION_FILE"
  echo "saved $JAR_FILE ($MC_VERSION build $build)"
}

gate_eula() {
  if [ "$DRY_RUN" = "1" ]; then
    if [ "$EULA" = "true" ]; then
      echo "(dry-run: would write eula=true to $EULA_FILE)"
    else
      echo "(dry-run: EULA=false -> start would stop here until EULA=true)"
    fi
    return 0
  fi
  mkdir -p "$(dirname "$EULA_FILE")"
  if [ "$EULA" = "true" ]; then
    echo "eula=true" > "$EULA_FILE"
    return 0
  fi
  if [ ! -f "$EULA_FILE" ]; then
    echo "eula=false" > "$EULA_FILE"
  fi
  if ! grep -q "^eula=true" "$EULA_FILE" 2>/dev/null; then
    echo "error: Mojang EULA not accepted. Set EULA=true in .env, redeploy, and restart." >&2
    echo "By setting EULA=true you agree to https://aka.ms/MinecraftEULA." >&2
    return 1
  fi
}

# ensure_property <file> <key> <value> — idempotent server.properties edit:
# updates the key when present, appends when missing. Only manages keys we
# own; every other line is left untouched.
ensure_property() {
  local file="$1" key="$2" value="$3"
  if [ ! -f "$file" ]; then
    echo "# Managed by run.sh (server-port/level-type); other lines untouched." > "$file"
  fi
  if grep -qE "^$key=" "$file"; then
    sed -i "s|^$key=.*|$key=$value|" "$file"
  else
    echo "$key=$value" >> "$file"
  fi
}

# ensure_instance_identity — per-instance ports/world-type. server-port is
# always enforced (two servers on one host must not share 25565); level-type
# only when LEVEL_TYPE is set (applies to FRESH worlds; existing worlds ignore
# it). white-list is always enforced: a restart must never silently open a
# private server (runtime `whitelist on` alone may not survive every path, and
# a `whitelist remove` is meaningless while enforcement is off). online-mode
# is always enforced from ONLINE_MODE (off/false -> false, anything else ->
# true) so .env is source of truth for offline (no-premium + SkinsRestorer).
# Geyser's Bedrock port is pre-seeded before first boot and patched on
# later boots (scoped to the bedrock: block so remote: stays intact).
ensure_instance_identity() {
  mkdir -p "$SERVER_DIR"
  ensure_property "$SERVER_DIR/server.properties" "server-port" "$MC_SERVER_PORT"
  ensure_property "$SERVER_DIR/server.properties" "white-list" "true"
  local _online_value="true"
  case "${ONLINE_MODE:-off}" in
    off|false|FALSE|OFF|False|0) _online_value="false" ;;
  esac
  ensure_property "$SERVER_DIR/server.properties" "online-mode" "$_online_value"
  if [ -n "${LEVEL_TYPE:-}" ]; then
    ensure_property "$SERVER_DIR/server.properties" "level-type" "$LEVEL_TYPE"
  fi
  if [ -n "${LEVEL_GENERATOR_SETTINGS:-}" ]; then
    ensure_property "$SERVER_DIR/server.properties" "generator-settings" "$LEVEL_GENERATOR_SETTINGS"
  fi
  if [ -n "${GAME_MODE:-}" ]; then
    ensure_property "$SERVER_DIR/server.properties" "gamemode" "$GAME_MODE"
  fi
  if [ -n "${FORCE_GAMEMODE:-}" ]; then
    ensure_property "$SERVER_DIR/server.properties" "force-gamemode" "$FORCE_GAMEMODE"
  fi
  local geyser_config="$SERVER_DIR/plugins/Geyser-Spigot/config.yml"
  if [ ! -f "$geyser_config" ]; then
    mkdir -p "$(dirname "$geyser_config")"
    printf 'bedrock:\n  address: 0.0.0.0\n  port: %s\n' "$GEYSER_PORT" > "$geyser_config"
    echo "pre-seeded Geyser Bedrock port $GEYSER_PORT (rest fills with defaults on boot)"
  elif grep -q "transport: nethernet" "$geyser_config"; then
    # Template-owned (server/templates/geyser-config.yml via geyser-config.sh):
    # the NetherNet token + ports are managed there. Hands off.
    echo "Geyser config is template-managed (nethernet); leaving untouched"
  else
    awk -v port="$GEYSER_PORT" '
      /^bedrock:/ { inbed=1 }
      inbed && /^  port:/ { $0="  port: " port; inbed=0 }
      /^[^[:space:]]/ && !/^bedrock:/ { inbed=0 }
      { print }
    ' "$geyser_config" > "$geyser_config.tmp" && mv "$geyser_config.tmp" "$geyser_config"
  fi
}

# apply_sleep_hook — survival-only night-skip boot hook (spec: night-skip).
# Polls the console for the server-ready marker (bounded), then sets +
# query-verifies players_sleeping_percentage=$SLEEP_PERCENTAGE. Loud but
# NON-FATAL by design: always returns 0 so a gamerule failure never kills a
# booted server (a running server with the wrong gamerule is recoverable via
# live:apply / sleep:apply; a killed server is an outage). Empty gate means
# skip without touching the console (creative isolation).
apply_sleep_hook() {
  if [ -z "${SLEEP_PERCENTAGE:-}" ]; then
    echo "sleep hook: skipped (SLEEP_PERCENTAGE unset/empty)."
    return 0
  fi
  local pct="$SLEEP_PERCENTAGE" tries=0 pane=""
  # Bounded poll for the Paper server-ready marker. Matches the full marker
  # line ("Done (57.764s)! For help, type \"help\"") rather than bare "Done":
  # a case-insensitive "Done" also matches plugin boot spam (false positive
  # sends the gamerule before the console accepts input, failing verify).
  while [ "$tries" -lt 24 ]; do
    pane="$(tmux capture-pane -p -t "=$TMUX_SESSION:" -S -12 2>/dev/null || true)"
    if printf '%s' "$pane" | grep -q 'Done ([0-9.]*s)! For help, type "help"'; then
      break
    fi
    sleep 5
    tries="$((tries + 1))"
  done
  if ! printf '%s' "$pane" | grep -q 'Done ([0-9.]*s)! For help, type "help"'; then
    echo "warning: sleep hook: server-ready marker not seen after ~120s; skipping gamerule (run live:apply once the server is up)." >&2
    return 0
  fi
  sleep 2 # settle: let the console finish enabling listeners before injecting
  tmux send-keys -t "=$TMUX_SESSION:" "gamerule players_sleeping_percentage $pct" C-m 2>/dev/null || true
  sleep 1
  tmux send-keys -t "=$TMUX_SESSION:" "gamerule players_sleeping_percentage" C-m 2>/dev/null || true
  sleep 2
  pane="$(tmux capture-pane -p -t "=$TMUX_SESSION:" -S -10 2>/dev/null || true)"
  if printf '%s' "$pane" | tr -d '\n' | grep -qE "currently set to $pct([^0-9]|$)"; then
    echo "sleep hook: players_sleeping_percentage=$pct confirmed."
    return 0
  fi
  echo "warning: sleep hook: could not confirm players_sleeping_percentage=$pct; run live:apply (or sleep:apply) once the server is up." >&2
  printf '%s\n' "$pane" | tail -6 >&2 || true
  return 0
}

# NOTE: all tmux targets below are EXACT session matches, never prefix.
# tmux otherwise resolves a bare name as a unique PREFIX, and 'minecraft' is
# a prefix of 'minecraft-creative': survival start/stop/logs would silently
# act on the creative instance whenever survival's own session is absent.
# Two forms, both required:
#   - target-session commands (has-session, kill-session): -t "=$TMUX_SESSION"
#   - target-pane commands (send-keys, capture-pane):      -t "=$TMUX_SESSION:"
#     (the trailing colon binds the exact session's current pane; the bare
#     "=name" form is NOT accepted there and fails with "can't find pane").
# (session creation with -s needs no '=' — it is always a literal name).
do_start() {
  local java_min
  java_min="$(paper_java_minimum "$MC_VERSION" 2>/dev/null)" || java_min=21
  require_java "$java_min"
  resolve_jar || return 1
  gate_eula || return 1
  if [ "$DRY_RUN" = "1" ]; then
    echo "(dry-run: would enforce server-port=$MC_SERVER_PORT in server.properties)"
    echo "(dry-run: would enforce white-list=true in server.properties)"
    [ -n "${LEVEL_TYPE:-}" ] && echo "(dry-run: would enforce level-type=$LEVEL_TYPE)"
    [ -n "${GAME_MODE:-}" ] && echo "(dry-run: would enforce gamemode=$GAME_MODE force-gamemode=${FORCE_GAMEMODE:-<unchanged>})"
    echo "(dry-run: would enforce Geyser Bedrock port $GEYSER_PORT)"
    echo "(dry-run: would ensure Spanish in-game text in $SERVER_DIR)"
  else
    ensure_instance_identity
    # Spanish in-game text (localize-server-ingame-text). Non-fatal by
    # design: ensure_localization returns 1 if a patch failed, and a
    # cosmetic text bug must never keep the server from starting.
    ensure_localization "$SERVER_DIR" || \
      echo "warning: localization incomplete; starting anyway." >&2
  fi
  if ! command -v tmux >/dev/null 2>&1; then
    echo "error: tmux not found on remote. Install tmux (e.g. sudo apt install tmux) and retry." >&2
    return 1
  fi
  if tmux has-session -t "=$TMUX_SESSION" 2>/dev/null; then
    if [ -n "$(instance_pids)" ]; then
      echo "tmux session '$TMUX_SESSION' already running paper; use restart to replace it."
      return 0
    fi
    # La sesión existe pero java ya no corre (pane muerto tras un stop):
    # reciclarla en vez de asumir que "ya está corriendo".
    tmux kill-session -t "=$TMUX_SESSION" 2>/dev/null || true
  fi
  tmux new-session -d -s "$TMUX_SESSION" -c "$SERVER_DIR"
  if [ "$DRY_RUN" = "1" ]; then
    # shellcheck disable=SC2086
    echo "would run in tmux '$TMUX_SESSION': java $(java_flags) -jar paper.jar nogui"
    if [ -z "${SLEEP_PERCENTAGE:-}" ]; then
      echo "(dry-run: post-boot sleep hook would skip — SLEEP_PERCENTAGE unset/empty, sends nothing)"
    else
      echo "(dry-run: post-boot sleep hook would poll for Done then set+query-verify players_sleeping_percentage=$SLEEP_PERCENTAGE)"
    fi
    echo "(dry-run: server not started)"
    return 0
  fi
  # shellcheck disable=SC2086
  tmux send-keys -t "=$TMUX_SESSION:" "cd '$SERVER_DIR' && exec java $(java_flags) -jar paper.jar nogui" C-m
  echo "started PaperMC in tmux session '$TMUX_SESSION' (reattach: tmux attach -t $TMUX_SESSION)"
  # Survival-only night-skip boot hook (covers start, restart, and host
  # @reboot — all flow through do_start). Loud but non-fatal by design.
  apply_sleep_hook || echo "warning: sleep hook failed; server keeps running (run live:apply)." >&2
}

do_stop() {
  if ! tmux has-session -t "=$TMUX_SESSION" 2>/dev/null; then
    echo "tmux session '$TMUX_SESSION' not running."
    return 0
  fi
  # Spanish stop announcement (wording lives in localize.sh, ES_STOP_ANNOUNCE).
  tmux send-keys -t "=$TMUX_SESSION:" "say ${ES_STOP_ANNOUNCE}" C-m || true
  sleep 5
  tmux send-keys -t "=$TMUX_SESSION:" "stop" C-m || true
  for _ in $(seq 1 24); do
    [ -z "$(instance_pids)" ] && break
    sleep 5
  done
  if [ -n "$(instance_pids)" ]; then
    echo "graceful stop timed out; killing session '$TMUX_SESSION'."
    tmux kill-session -t "=$TMUX_SESSION" || true
  else
    echo "server stopped."
  fi
}

# instance_pids — PIDs of paper.jar processes whose working directory is
# $SERVER_DIR (i.e. belonging to THIS instance, not a sibling server).
instance_pids() {
  local pid cwd
  for pid in $(pgrep -f "paper\.jar" 2>/dev/null); do
    cwd="$(readlink "/proc/$pid/cwd" 2>/dev/null || true)"
    [ "$cwd" = "$SERVER_DIR" ] && echo "$pid"
  done
  return 0 # last [ ] test may be false when a sibling instance owns the last pid
}

do_status() {
  local tmux_state="missing" java_state="missing" pids
  if tmux has-session -t "=$TMUX_SESSION" 2>/dev/null; then tmux_state="alive"; fi
  pids="$(instance_pids)"
  if [ -n "$pids" ]; then java_state="alive (pid $(echo "$pids" | head -1))"; fi
  echo "tmux session '$TMUX_SESSION': $tmux_state"
  echo "java paper.jar: $java_state"
  if [ "$tmux_state" = "alive" ] && [ "$java_state" != "missing" ]; then
    return 0
  fi
  return 1
}

do_logs() {
  if ! tmux has-session -t "=$TMUX_SESSION" 2>/dev/null; then
    echo "tmux session '$TMUX_SESSION' not running; no logs."
    return 1
  fi
  tmux capture-pane -p -t "=$TMUX_SESSION:" -S -100
}

case "$CMD" in
  resolve) resolve_jar ;;
  start) do_start ;;
  stop) do_stop ;;
  restart)
    do_stop || true
    do_start ;;
  status) do_status ;;
  logs) do_logs ;;
  --help|-h|help) usage ;;
  *)
    echo "error: unknown command '$CMD'" >&2
    usage >&2
    exit 1 ;;
esac
