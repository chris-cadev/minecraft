#!/usr/bin/env bash
# deploy: sync server payload to labserv001 without touching world data,
# then resolve the pinned Paper jar remotely.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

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

echo "syncing payload to $LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR ..."
# Never wipe world data or live access control: exclude worlds, logs, tunnels,
# and whitelist.json (managed hot via whitelist.sh, never by deploy).
rsync -avz --exclude 'world*' --exclude 'logs/' --exclude '.tunnel/' --exclude 'work/' --exclude 'templates/' --exclude 'whitelist*.json' --exclude 'plugins/AuthMe/*.db*' --exclude 'plugins/AuthMe/*.sqlite*' \
  -e "ssh -p $LABSERV_PORT -i $RSYNC_KEY -o BatchMode=yes" \
  "$REPO_ROOT/server/" "$LABSERV_USER@$LABSERV_HOST:$REMOTE_DIR/"
ssh_remote "chmod +x '$REMOTE_DIR/scripts/'*.sh"

echo "resolving Paper jar remotely (MC_VERSION=$MC_VERSION PAPER_BUILD=$PAPER_BUILD) ..."
# shellcheck disable=SC2086
ssh_remote "$REMOTE_RUN_ENV bash '$REMOTE_DIR/scripts/run.sh' resolve"

echo "deploy OK: payload synced, world/ preserved, jar pinned to $MC_VERSION/$PAPER_BUILD."
echo "Next: mise run start   (status: mise run status, logs: mise run logs)"
