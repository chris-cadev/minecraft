# Shared helpers for server/scripts/*.sh (local + remote use).
# Shellcheck-friendly bash. Source with: . "$(dirname "$0")/common.sh"
# shellcheck shell=bash
set -euo pipefail

# Repo root = parent of parent of this file when run from a checkout;
# on the remote host the synced scripts live under $REMOTE_DIR/scripts.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." 2>/dev/null && pwd || echo "$SCRIPT_DIR")"

# Load .env from repo root when present (local runs), but ONLY for variables
# that are not already set — so `creative:*` mise tasks (and callers) can
# override per-instance values (REMOTE_DIR, TMUX_SESSION, ports, ...) via
# the environment. Remote runs get env from the ssh caller.
if [ -f "$REPO_ROOT/.env" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in ''|'#'*) continue ;; *'='*) ;; *) continue ;; esac
    key="${line%%=*}"
    key="$(echo "$key" | tr -d '[:space:]')"
    case "$key" in ''|*[!A-Za-z0-9_]* ) continue ;; esac
    if [ -z "${!key+x}" ]; then
      val="${line#*=}"
      case "$val" in
        '"'*'"') val="${val#\"}"; val="${val%\"}" ;;
        "'"*"'") val="${val#\'}"; val="${val%\'}" ;;
      esac
      printf -v "$key" '%s' "$val"
      export "$key"
    fi
  done < "$REPO_ROOT/.env"
fi

# Tool PATH bootstrap (needed on BOTH ends):
# non-interactive ssh never sources shell rc files, so mise-managed tools
# (java, tmux, …) installed via `mise use -g` are invisible unless their
# shim dirs are on PATH. Prepend every candidate that exists — harmless
# when absent, decisive when present. Remote run.sh sources this same file,
# so remote checks benefit automatically.
for _d in "$HOME/.local/share/mise/shims" "$HOME/.mise/shims" "$HOME/.local/bin"; do
  if [ -d "$_d" ]; then
    case ":$PATH:" in
      *":$_d:"*) ;;
      *) PATH="$_d:$PATH" ;;
    esac
  fi
done
unset _d

# Defaults (mirror .env.example; nothing hardcoded downstream of this).
: "${LABSERV_HOST:=}"
: "${LABSERV_PORT:=22}"
: "${LABSERV_USER:=chris}"
: "${SSH_KEY:=$HOME/.ssh/id_ed25519}"
: "${REMOTE_DIR:=/home/chris/services/minecraft}"
: "${MC_VERSION:=26.3}"
: "${PAPER_BUILD:=latest}"
# Geyser/Floodgate (Bedrock support via Geyser-Spigot + Floodgate-Spigot).
: "${GEYSER_VERSION:=latest}"
: "${GEYSER_BUILD:=latest}"
: "${FLOODGATE_VERSION:=latest}"
: "${FLOODGATE_BUILD:=latest}"
# AuthMe (login passwords, login-auth change): pinned Paper build.
: "${AUTHME_VERSION:=6.0.1}"
# PacketEvents (AuthMe ProtectInventory/DenyTabComplete dependency, no config).
: "${PACKETEVENTS_VERSION:=2.14.0}"
# SkinsRestorer (offline skins, base plugin for both instances).
: "${SKINSRESTORER_VERSION:=15.12.6}"
# Backuper (hourly world+state backups, core plugin for survival + creative).
: "${BACKUPER_VERSION:=4.1.3}"
: "${MC_MEMORY_MIN:=1G}"
: "${MC_MEMORY_MAX:=4G}"
: "${TMUX_SESSION:=minecraft}"
: "${EULA:=false}"
: "${TUNNEL_PROVIDER:=playit}"
: "${TUNNEL_SECRET:=}"
: "${TUNNEL_SESSION:=mc-tunnel}"
# Per-instance identity (multi-server on one host). LEVEL_TYPE empty = don't
# touch server.properties (safe default for the main server); set to e.g.
# minecraft:flat for a creative instance (applies to FRESH worlds only).
: "${MC_SERVER_PORT:=25565}"
: "${LEVEL_TYPE:=}"
: "${LEVEL_GENERATOR_SETTINGS:=}"
# GAME_MODE empty = don't touch (main stays as generated). Creative: creative.
: "${GAME_MODE:=}"
# FORCE_GAMEMODE forces every login to GAME_MODE (true/false, empty = don't touch).
: "${FORCE_GAMEMODE:=}"
: "${GEYSER_PORT:=19132}"
# ONLINE_MODE off = offline (no-premium) + SkinsRestorer; on = premium-only Mojang auth.
: "${ONLINE_MODE:=off}"
# SLEEP_PERCENTAGE gates the survival night-skip hook (spec: night-skip /
# live-apply). Survival sets 20 (see .env.example); unset/empty means skip —
# creative tasks explicitly export it empty so the gate can never leak on.
: "${SLEEP_PERCENTAGE:=}"

# Assignments forwarded to remote run.sh invocations (wrappers + deploy).
# Computed after .env load so task-level overrides win. REMOTE_DIR is FIRST
# and mandatory: without it the remote side falls back to the main-server
# default and one instance operates on the other's directory.
REMOTE_RUN_ENV="REMOTE_DIR='$REMOTE_DIR' MC_VERSION='$MC_VERSION' PAPER_BUILD='$PAPER_BUILD' MC_MEMORY_MIN='$MC_MEMORY_MIN' MC_MEMORY_MAX='$MC_MEMORY_MAX' TMUX_SESSION='$TMUX_SESSION' EULA='$EULA' MC_SERVER_PORT='$MC_SERVER_PORT' LEVEL_TYPE='$LEVEL_TYPE' LEVEL_GENERATOR_SETTINGS='$LEVEL_GENERATOR_SETTINGS' GAME_MODE='$GAME_MODE' FORCE_GAMEMODE='$FORCE_GAMEMODE' GEYSER_PORT='$GEYSER_PORT' ONLINE_MODE='$ONLINE_MODE' SLEEP_PERCENTAGE='$SLEEP_PERCENTAGE'"

FILL_API="https://fill.papermc.io/v3/projects/paper"
# NOTE (Nov 2026): Paper API v2 (api.papermc.io) is sunset (410 gone).
# Resolution uses PaperMC Fill v3. MC_VERSION stays an opaque string
# (Mojang 26.x-safe: no "1." assumptions). Old pins like 1.21.11 still resolve.

# require_var NAME — abort naming the missing variable + pointer (spec: remote-deploy).
require_var() {
  local name="$1" value="${!1:-}"
  if [ -z "$value" ]; then
    echo "error: $name is not set. Copy .env.example to .env and fill in $name." >&2
    exit 1
  fi
}

require_remote_vars() {
  require_var LABSERV_HOST
  # PORT/USER/REMOTE_DIR have safe defaults; HOST (+ key material at use time) do not.
}

# Remote shell preamble: same shim bootstrap for ad-hoc ssh commands, which
# never source common.sh on the remote side. Kept single-line for ssh.
REMOTE_BOOTSTRAP='for d in "$HOME/.local/share/mise/shims" "$HOME/.mise/shims" "$HOME/.local/bin"; do [ -d "$d" ] && case ":$PATH:" in *":$d:"*) ;; *) PATH="$d:$PATH";; esac; done'

# ssh_remote [cmd...] — run a command on labserv001. No args ⇒ interactive shell.
# Key auth, non-interactive under normal operation; host-key verification stays
# strict (default) so new/changed host keys fail loudly instead of silently.
ssh_remote() {
  require_remote_vars
  local key="$SSH_KEY"
  # Tilde expansion (neither bash `source` nor ${var#~/} can be relied on for
  # this across bash versions — slice the prefix explicitly).
  case "$key" in
    "~/"*) key="$HOME/${key:2}" ;;
    "~") key="$HOME" ;;
  esac
  if [ ! -f "$key" ]; then
    echo "error: SSH_KEY '$SSH_KEY' not found. Set SSH_KEY to your private key path." >&2
    exit 1
  fi
  if [ $# -eq 0 ]; then
    ssh -p "$LABSERV_PORT" -i "$key" -o BatchMode=yes -o ConnectTimeout=10 \
      "$LABSERV_USER@$LABSERV_HOST"
  else
    ssh -p "$LABSERV_PORT" -i "$key" -o BatchMode=yes -o ConnectTimeout=10 \
      "$LABSERV_USER@$LABSERV_HOST" "$REMOTE_BOOTSTRAP; $*"
  fi
}

# paper_version_json — raw Fill v3 version metadata, or fail fast on bad version.
paper_version_json() {
  local version="$1" json
  if ! json="$(curl -fsSL --max-time 20 "$FILL_API/versions/$version" 2>/dev/null)"; then
    echo "error: unknown MC_VERSION '$version' (Fill has no such Paper version)." >&2
    echo "error: check MC_VERSION in .env; browse https://fill.papermc.io (e.g. 26.3, 1.21.11)." >&2
    return 1
  fi
  echo "$json"
}

# paper_java_minimum — minimum Java major for a version (21 for 1.21.x, 25 for 26.x).
paper_java_minimum() {
  local version="$1" json min
  json="$(paper_version_json "$version")" || return 1
  min="$(echo "$json" | grep -o '"minimum":[0-9]*' | head -1 | grep -o '[0-9]*')"
  echo "${min:-21}"
}

# paper_build_number — echo numeric build for $PAPER_BUILD ("latest" supported).
# Treats MC_VERSION as an opaque string (Mojang 26.x-safe: no "1." assumptions).
paper_build_number() {
  local version="$1" want="$2" json build
  if [ "$want" != "latest" ]; then
    # Verify the pinned build exists (fail fast on typos).
    if ! json="$(curl -fsSL --max-time 20 "$FILL_API/versions/$version/builds/$want" 2>/dev/null)"; then
      echo "error: Paper build $want for MC_VERSION '$version' does not exist." >&2
      return 1
    fi
    echo "$want"
    return 0
  fi
  if ! json="$(curl -fsSL --max-time 20 "$FILL_API/versions/$version/builds/latest" 2>/dev/null)"; then
    echo "error: unknown MC_VERSION '$version' (Fill has no such Paper version)." >&2
    echo "error: check MC_VERSION in .env; browse https://fill.papermc.io (e.g. 26.3, 1.21.11)." >&2
    return 1
  fi
  build="$(echo "$json" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')"
  if [ -z "${build:-}" ]; then
    echo "error: no builds listed for MC_VERSION '$version'." >&2
    return 1
  fi
  echo "$build"
}

# paper_build_json — raw Fill v3 metadata for one numeric build.
paper_build_json() {
  local version="$1" build="$2"
  curl -fsSL --max-time 20 "$FILL_API/versions/$version/builds/$build" 2>/dev/null || {
    echo "error: Paper build $build for MC_VERSION '$version' does not exist." >&2
    return 1
  }
}

# paper_jar_info — echo "<build> <jar-name> <download-url> <sha256>".
paper_jar_info() {
  local version="$1" want="$2" build json jar url sha
  build="$(paper_build_number "$version" "$want")" || return 1
  json="$(paper_build_json "$version" "$build")" || return 1
  jar="$(echo "$json" | grep -o '"name":"[^"]*\.jar"' | head -1 | cut -d'"' -f4)"
  url="$(echo "$json" | grep -o '"url":"[^"]*"' | head -1 | cut -d'"' -f4)"
  sha="$(echo "$json" | grep -o '"sha256":"[0-9a-fA-F]*"' | head -1 | cut -d'"' -f4)"
  if [ -z "${jar:-}" ] || [ -z "${url:-}" ]; then
    echo "error: could not determine jar download for $version build $build." >&2
    return 1
  fi
  echo "$build $jar $url ${sha:-}"
}

# paper_jar_url — echo the download URL for $MC_VERSION/$PAPER_BUILD.
paper_jar_url() {
  paper_jar_info "$1" "$2" | cut -d' ' -f3
}

GEYSER_API="https://download.geysermc.org/v2/projects"

# geyser_resolve <project> <want-version> <want-build>
# Echo "<version> <build>". "latest" supported for both (last entry wins).
geyser_resolve() {
  local project="$1" want_v="$2" want_b="$3" version build json
  if [ "$want_v" = "latest" ]; then
    json="$(curl -fsSL --max-time 20 "$GEYSER_API/$project" 2>/dev/null)" || {
      echo "error: could not list $project versions (network/API?)." >&2
      return 1
    }
    version="$(echo "$json" | grep -o '"versions":\[[^]]*\]' | grep -o '"[0-9][^"]*"' | tr -d '"' | tail -1)"
  else
    version="$want_v"
  fi
  if [ -z "${version:-}" ]; then
    echo "error: no $project version found (want: $want_v)." >&2
    return 1
  fi
  if [ "$want_b" = "latest" ]; then
    json="$(curl -fsSL --max-time 20 "$GEYSER_API/$project/versions/$version" 2>/dev/null)" || {
      echo "error: unknown $project version '$version'." >&2
      return 1
    }
    build="$(echo "$json" | grep -o '"builds":\[[0-9, ]*\]' | grep -o '[0-9]*' | tail -1)"
  else
    build="$want_b"
  fi
  if [ -z "${build:-}" ]; then
    echo "error: no $project build found for version '$version' (want: $want_b)." >&2
    return 1
  fi
  echo "$version $build"
}

# geyser_jar_url <project> <version> <build> — direct jar download URL.
geyser_jar_url() {
  echo "$GEYSER_API/$1/versions/$2/builds/$3/downloads/spigot"
}

# authme_resolve <want-version> — echo "<version>". "latest" queries GitHub.
authme_resolve() {
  local want="$1" tag
  if [ "$want" != "latest" ]; then
    echo "$want"
    return 0
  fi
  tag="$(curl -fsSL --max-time 20 https://api.github.com/repos/AuthMe/AuthMeReloaded/releases/latest 2>/dev/null | grep -o '"tag_name": *"[^"]*"' | head -1 | cut -d'"' -f4)" || true
  if [ -z "${tag:-}" ]; then
    echo "error: could not resolve latest AuthMe version (network/API?)." >&2
    return 1
  fi
  echo "$tag"
}

# authme_jar_url <version> — direct Paper-build jar download URL.
authme_jar_url() {
  echo "https://github.com/AuthMe/AuthMeReloaded/releases/download/$1/AuthMe-$1-Paper.jar"
}

# packetevents_resolve <want-version> — echo "<version>". "latest" queries GitHub.
packetevents_resolve() {
  local want="$1" tag
  if [ "$want" != "latest" ]; then
    echo "$want"
    return 0
  fi
  tag="$(curl -fsSL --max-time 20 https://api.github.com/repos/retrooper/packetevents/releases/latest 2>/dev/null | grep -o '"tag_name": *"[^"]*"' | head -1 | cut -d'"' -f4 | sed 's/^v//')" || true
  if [ -z "${tag:-}" ]; then
    echo "error: could not resolve latest PacketEvents version (network/API?)." >&2
    return 1
  fi
  echo "$tag"
}

# packetevents_jar_url <version> — direct spigot jar download URL.
packetevents_jar_url() {
  echo "https://github.com/retrooper/packetevents/releases/download/v$1/packetevents-spigot-$1.jar"
}

# skinsrestorer_resolve <want-version> — echo "<version>". "latest" queries Hangar.
skinsrestorer_resolve() {
  local want="$1" tag
  if [ "$want" != "latest" ]; then
    echo "$want"
    return 0
  fi
  tag="$(curl -fsSL --max-time 20 "https://hangar.papermc.io/api/v1/projects/SRTeam/SkinsRestorer/versions?limit=1&offset=0&chan=Release" 2>/dev/null | grep -o '"name":"[^"]*"' | head -1 | cut -d'"' -f4)" || true
  if [ -z "${tag:-}" ]; then
    echo "error: could not resolve latest SkinsRestorer version (network/API?)." >&2
    return 1
  fi
  echo "$tag"
}

# skinsrestorer_jar_url <version> — direct PAPER jar download URL (HangarCDN).
skinsrestorer_jar_url() {
  echo "https://hangarcdn.papermc.io/plugins/SRTeam/SkinsRestorer/versions/$1/PAPER/SkinsRestorer.jar"
}

MODRINTH_API="https://api.modrinth.com/v2"

# modrinth_resolve <slug> <pin> <mc-version> — echo "<version> <jar-url>".
# Queries the Modrinth version list for a Paper build of <mc-version>.
# <pin>: exact version_number, prefix match on a version boundary
# (e.g. "1.4" matches "1.4.6" but not "1.41"), or "latest" (newest match).
# JSON is parsed with python3 (already required locally by applier.py) —
# grep cannot reliably split Modrinth's multi-object array responses.
modrinth_resolve() {
  local slug="$1" pin="$2" mc="$3" json out
  if ! command -v python3 >/dev/null 2>&1; then
    echo "error: python3 is required to resolve Modrinth plugin '$slug'." >&2
    return 1
  fi
  if ! json="$(curl -fsSL --max-time 30 "$MODRINTH_API/project/$slug/version" 2>/dev/null)"; then
    echo "error: unknown Modrinth project '$slug' (bad slug or network/API failure)." >&2
    echo "error: check the slug at https://modrinth.com/plugins (e.g. luckperms)." >&2
    return 1
  fi
  if ! out="$(printf '%s' "$json" | python3 -c '
import json, sys
pin, mc = sys.argv[1], sys.argv[2]
for v in json.load(sys.stdin):
    if mc not in v.get("game_versions", []):
        continue
    if "paper" not in v.get("loaders", []):
        continue
    vn = v.get("version_number", "")
    if pin != "latest":
        if vn != pin:
            if not vn.startswith(pin) or vn[len(pin)].isdigit():
                continue
    files = [f for f in v.get("files", []) if f.get("primary")] or v.get("files", [])
    if not files:
        continue
    print(vn, files[0]["url"])
    break
else:
    sys.exit(1)
' "$pin" "$mc")"; then
    echo "error: no build of '$slug' matches pin '$pin' for Minecraft $mc (Paper)." >&2
    echo "error: check $slug versions at https://modrinth.com/project/$slug/versions." >&2
    return 1
  fi
  echo "$out"
}

java_flags() {
  echo "-Xms$MC_MEMORY_MIN -Xmx$MC_MEMORY_MAX"
}
