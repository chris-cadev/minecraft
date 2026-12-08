#!/usr/bin/env bash
# deploy: sync server payload to labserv001 without touching world data,
# then resolve the pinned Paper jar remotely.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"

# Usage: deploy.sh [--fetch-only]
# fetch-only: resolve/download jars locally and stop before any remote step
# (verifies pins without touching the server).
FETCH_ONLY=false
for _arg in "$@"; do
  case "$_arg" in
    --fetch-only) FETCH_ONLY=true ;;
    *) echo "error: unknown argument '$_arg' (usage: deploy.sh [--fetch-only])" >&2; exit 1 ;;
  esac
done
unset _arg
if [ "$FETCH_ONLY" = false ]; then
  require_remote_vars
fi

if ! command -v rsync >/dev/null 2>&1; then
  echo "error: rsync not found locally. Install rsync and retry." >&2
  exit 1
fi
RSYNC_KEY="$SSH_KEY"
case "$RSYNC_KEY" in "~/"*) RSYNC_KEY="$HOME/${RSYNC_KEY:2}" ;; "~") RSYNC_KEY="$HOME" ;; esac

echo "resolving Bedrock plugins (Geyser $GEYSER_VERSION/$GEYSER_BUILD, Floodgate $FLOODGATE_VERSION/$FLOODGATE_BUILD) ..."
mkdir -p "$REPO_ROOT/server/plugins"
fetch_plugin() { # <project> <want-version> <want-build> <dest-jar>
  local project="$1" want_v="$2" want_b="$3" dest="$4" resolved version build url marker
  resolved="$(geyser_resolve "$project" "$want_v" "$want_b")" || return 1
  version="$(echo "$resolved" | cut -d' ' -f1)"
  build="$(echo "$resolved" | cut -d' ' -f2)"
  marker="$dest.version"
  if [ -f "$marker" ] && [ "$(cat "$marker")" = "$project/$version/$build" ] && [ -f "$dest" ]; then
    echo "$project already at $version build $build"
    return 0
  fi
  url="$(geyser_jar_url "$project" "$version" "$build")"
  echo "downloading $project $version build $build ..."
  curl -fsSL --max-time 300 -o "$dest.tmp" "$url"
  mv "$dest.tmp" "$dest"
  echo "$project/$version/$build" > "$marker"
}
fetch_plugin geyser "$GEYSER_VERSION" "$GEYSER_BUILD" "$REPO_ROOT/server/plugins/geyser.jar"
fetch_plugin floodgate "$FLOODGATE_VERSION" "$FLOODGATE_BUILD" "$REPO_ROOT/server/plugins/floodgate.jar"

echo "resolving AuthMe (Paper $AUTHME_VERSION) ..."
fetch_authme() { # <want-version> <dest-jar>
  local want_v="$1" dest="$2" version url marker
  version="$(authme_resolve "$want_v")" || return 1
  marker="$dest.version"
  if [ -f "$marker" ] && [ "$(cat "$marker")" = "authme/$version/Paper" ] && [ -f "$dest" ]; then
    echo "authme already at $version (Paper)"
    return 0
  fi
  url="$(authme_jar_url "$version")"
  echo "downloading authme $version (Paper) ..."
  curl -fsSL --max-time 300 -o "$dest.tmp" "$url"
  mv "$dest.tmp" "$dest"
  echo "authme/$version/Paper" > "$marker"
}
fetch_authme "$AUTHME_VERSION" "$REPO_ROOT/server/plugins/authme.jar"

echo "resolving PacketEvents (spigot $PACKETEVENTS_VERSION) ..."
fetch_packetevents() { # <want-version> <dest-jar>
  local want_v="$1" dest="$2" version url marker
  version="$(packetevents_resolve "$want_v")" || return 1
  marker="$dest.version"
  if [ -f "$marker" ] && [ "$(cat "$marker")" = "packetevents/$version/spigot" ] && [ -f "$dest" ]; then
    echo "packetevents already at $version (spigot)"
    return 0
  fi
  url="$(packetevents_jar_url "$version")"
  echo "downloading packetevents $version (spigot) ..."
  curl -fsSL --max-time 300 -o "$dest.tmp" "$url"
  mv "$dest.tmp" "$dest"
  echo "packetevents/$version/spigot" > "$marker"
}
fetch_packetevents "$PACKETEVENTS_VERSION" "$REPO_ROOT/server/plugins/packetevents.jar"

echo "resolving SkinsRestorer (Paper $SKINSRESTORER_VERSION) ..."
fetch_skinsrestorer() { # <want-version> <dest-jar>
  local want_v="$1" dest="$2" version url marker
  version="$(skinsrestorer_resolve "$want_v")" || return 1
  marker="$dest.version"
  if [ -f "$marker" ] && [ "$(cat "$marker")" = "skinsrestorer/$version/Paper" ] && [ -f "$dest" ]; then
    echo "skinsrestorer already at $version (Paper)"
    return 0
  fi
  url="$(skinsrestorer_jar_url "$version")"
  echo "downloading skinsrestorer $version (Paper) ..."
  curl -fsSL --max-time 300 -o "$dest.tmp" "$url"
  mv "$dest.tmp" "$dest"
  echo "skinsrestorer/$version/Paper" > "$marker"
}
fetch_skinsrestorer "$SKINSRESTORER_VERSION" "$REPO_ROOT/server/plugins/skinsrestorer.jar"

# Gameplay plugins (add-gameplay-plugins): survival-only. The creative:* mise
# tasks set GAMEPLAY_PLUGINS=false inline, which skips the fetches below AND
# excludes the jars from the sync (spec: plugin-curation / Survival-only
# delivery). slug:ENV_VAR pairs — the env var pins the Modrinth version.
GAMEPLAY_PLUGINS="${GAMEPLAY_PLUGINS:-true}"
GAMEPLAY_PLUGIN_PAIRS="luckperms:LUCKPERMS_VERSION simpletp:SIMPLETP_VERSION blockprot-reloaded:BLOCKPROT_VERSION simpletrading:SIMPLETRADING_VERSION server_waypoint:WAYPOINTS_VERSION all-in-one-veinminer:VEINMINER_VERSION timberella:TIMBERELLA_VERSION custom-join-messages:CUSTOMJOINMESSAGES_VERSION gravesx:GRAVESX_VERSION bettersort:BETTERSORT_VERSION worldedit:WORLDEDIT_VERSION worldguard:WORLDGUARD_VERSION bluemap:BLUEMAP_VERSION decentholograms:DECENTHOLOGRAMS_VERSION"

fetch_modrinth_plugin() { # <slug> <pin> <dest-jar>
  local slug="$1" want="$2" dest="$3" resolved version url marker
  resolved="$(modrinth_resolve "$slug" "$want" "$MC_VERSION")" || return 1
  version="$(echo "$resolved" | cut -d' ' -f1)"
  url="$(echo "$resolved" | cut -d' ' -f2)"
  marker="$dest.version"
  if [ -f "$marker" ] && [ "$(cat "$marker")" = "modrinth/$slug/$version" ] && [ -f "$dest" ]; then
    echo "$slug already at $version"
    return 0
  fi
  echo "downloading $slug $version ..."
  curl -fsSL --max-time 300 -o "$dest.tmp" "$url"
  mv "$dest.tmp" "$dest"
  echo "modrinth/$slug/$version" > "$marker"
}

echo "resolving Backuper (core Paper backup, both instances) ..."
require_var "BACKUPER_VERSION"
fetch_modrinth_plugin "backuper" "$BACKUPER_VERSION" "$REPO_ROOT/server/plugins/backuper.jar"

if [ "$GAMEPLAY_PLUGINS" = "false" ]; then
  echo "GAMEPLAY_PLUGINS=false: skipping gameplay plugin fetch (creative instance)."
else
  echo "resolving gameplay plugins (MC_VERSION=$MC_VERSION) ..."
  mkdir -p "$REPO_ROOT/server/plugins"
  for _pair in $GAMEPLAY_PLUGIN_PAIRS; do
    _slug="${_pair%%:*}"
    _var="${_pair##*:}"
    require_var "$_var"
    fetch_modrinth_plugin "$_slug" "${!_var}" "$REPO_ROOT/server/plugins/$_slug.jar"
  done
  unset _pair _slug _var
  # MxEventChest (add-mx-event-chest-plugin): micro-plugin propio, se compila
  # localmente con server/plugins-src/mx-event-chest/build.sh (javac + paper-api).
  # El marker incluye el hash de las fuentes: rebuildea solo si cambió algo.
  require_var "MXEVENTCHEST_VERSION"
  _mxsrc="$REPO_ROOT/server/plugins-src/mx-event-chest"
  _mxjar="$REPO_ROOT/server/plugins/mx-event-chest.jar"
  _mxmarker="$_mxjar.version"
  _mxhash="$(cd "$_mxsrc" && cat build.sh plugin.yml config.yml $(find src -name '*.java' | sort) | sha256sum | cut -d' ' -f1)"
  _mxwant="local/mx-event-chest/$MXEVENTCHEST_VERSION/$_mxhash"
  if [ -f "$_mxmarker" ] && [ "$(cat "$_mxmarker")" = "$_mxwant" ] && [ -f "$_mxjar" ]; then
    echo "mx-event-chest already at $MXEVENTCHEST_VERSION"
  else
    echo "building mx-event-chest $MXEVENTCHEST_VERSION ..."
    bash "$_mxsrc/build.sh"
    cp "$_mxsrc/mx-event-chest.jar" "$_mxjar.tmp"
    mv "$_mxjar.tmp" "$_mxjar"
    echo "$_mxwant" > "$_mxmarker"
  fi
  unset _mxsrc _mxjar _mxmarker _mxhash _mxwant
  # MxTributes (add-tributes-sky-hologram): micro-plugin propio, reemplazo del
  # mensaje vanilla de muerte (holo en cielo por cluster + canon + causa en ES).
  # Se compila localmente igual que mx-event-chest. Survival-only.
  require_var "MXTRIBUTES_VERSION"
  _mtsrc="$REPO_ROOT/server/plugins-src/mx-tributes"
  _mtjar="$REPO_ROOT/server/plugins/mx-tributes.jar"
  _mtmarker="$_mtjar.version"
  _mthash="$(cd "$_mtsrc" && cat build.sh plugin.yml config.yml $(find src -name '*.java' | sort) | sha256sum | cut -d' ' -f1)"
  _mtwant="local/mx-tributes/$MXTRIBUTES_VERSION/$_mthash"
  if [ -f "$_mtmarker" ] && [ "$(cat "$_mtmarker")" = "$_mtwant" ] && [ -f "$_mtjar" ]; then
    echo "mx-tributes already at $MXTRIBUTES_VERSION"
  else
    echo "building mx-tributes $MXTRIBUTES_VERSION ..."
    bash "$_mtsrc/build.sh"
    cp "$_mtsrc/mx-tributes.jar" "$_mtjar.tmp"
    mv "$_mtjar.tmp" "$_mtjar"
    echo "$_mtwant" > "$_mtmarker"
  fi
  unset _mtsrc _mtjar _mtmarker _mthash _mtwant
fi

if [ "$FETCH_ONLY" = true ]; then
  echo "fetch-only: jars resolved locally; skipping sync and remote steps."
  exit 0
fi

echo "syncing payload to $LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR ..."
# Never wipe world data or live access control: exclude worlds, logs, tunnels,
# and whitelist.json (managed hot via whitelist.sh, never by deploy).
# GAMEPLAY_PLUGINS=false (creative) additionally keeps the gameplay jars out
# of the sync so they can never land on that instance.
GAMEPLAY_RSYNC_EXCLUDES=()
if [ "$GAMEPLAY_PLUGINS" = "false" ]; then
  for _pair in $GAMEPLAY_PLUGIN_PAIRS; do
    _slug="${_pair%%:*}"
    GAMEPLAY_RSYNC_EXCLUDES+=(--exclude "$_slug.jar" --exclude "$_slug.jar.version")
  done
  unset _pair _slug
  # Event-stack data is survival-only too (no jars read it on creative):
  # keep creative pristine. Retired PlayerKits2 entries stay excluded so the
  # orphaned remote files are never re-synced (rsync never deletes).
  GAMEPLAY_RSYNC_EXCLUDES+=(--exclude 'MxEventChest/' --exclude 'mx-event-chest.jar' --exclude 'mx-event-chest.jar.version' --exclude 'MxTributes/' --exclude 'mx-tributes.jar' --exclude 'mx-tributes.jar.version' --exclude 'decentholograms.jar' --exclude 'decentholograms.jar.version' --exclude 'DecentHolograms/' --exclude 'CustomJoinMessages/' --exclude 'mx-events/' --exclude '/commands.yml' --exclude 'playerkits-2.jar' --exclude 'playerkits-2.jar.version' --exclude 'PlayerKits2/')
fi
# NOTE: `world*` is anchored (`/world*`) so it only matches the top-level
# world data dirs — an unanchored pattern would also exclude any plugin jar
# starting with "world" (e.g. worldedit.jar, worldguard.jar).
rsync -avz --exclude '/world*' --exclude 'logs/' --exclude '.tunnel/' --exclude 'work/' --exclude 'templates/' --exclude 'whitelist*.json' --exclude 'plugins/AuthMe/*.db*' --exclude 'plugins/AuthMe/*.sqlite*' --exclude 'plugins-src/*/build/' --exclude 'plugins-src/*/libs/' --exclude 'plugins-src/*/*.jar' "${GAMEPLAY_RSYNC_EXCLUDES[@]}" \
  -e "ssh -p $LABSERV_PORT -i $RSYNC_KEY -o BatchMode=yes" \
  "$REPO_ROOT/server/" "$LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR/"
ssh_remote "chmod +x '$REMOTE_DIR/scripts/'*.sh"

echo "resolving Paper jar remotely (MC_VERSION=$MC_VERSION PAPER_BUILD=$PAPER_BUILD) ..."
# shellcheck disable=SC2086
ssh_remote "$REMOTE_RUN_ENV bash '$REMOTE_DIR/scripts/run.sh' resolve"

echo "deploy OK: payload synced, world/ preserved, jar pinned to $MC_VERSION/$PAPER_BUILD."
echo "Next: mise run start   (status: mise run status, logs: mise run logs)"
