#!/usr/bin/env bash
# localize.sh — Spanish in-game text for both Minecraft instances.
#
# Single home for every player-facing Spanish string (spec: server-localization).
# Sourced by run.sh's start path so it is applied before every boot, and
# runnable standalone for verification:
#   bash server/scripts/localize.sh <server-dir>
#
# Contract (same as run.sh's ensure_property): create-if-missing,
# update-if-present, every other line left untouched. It owns only the text
# listed below — never config keys, enum values, <lang:...> components, or
# Geyser's template-owned config (that file is rendered by geyser-config.sh).
# shellcheck shell=bash

# --- Spanish strings (the only place wording lives) -------------------------

ES_MOTD='Servidor entre amigos'

# spigot.yml -> messages.*
ES_MSG_WHITELIST='No estás en la whitelist de este servidor.'
ES_MSG_UNKNOWN_CMD='Comando desconocido. Escribe "/help" para ayuda.'
ES_MSG_SERVER_FULL='¡El servidor está lleno!'
ES_MSG_OUTDATED_CLIENT='Cliente desactualizado. Usa {0}'
ES_MSG_OUTDATED_SERVER='Servidor desactualizado. Estoy en {0}'
ES_MSG_RESTART='El servidor se está reiniciando.'

# bukkit.yml -> settings.shutdown-message
ES_SHUTDOWN='El servidor se ha cerrado.'

# paper-global.yml -> messages.*
ES_NO_PERMISSION='<red>No tienes permiso para ejecutar este comando. Contacta con los administradores si crees que esto es un error.'
ES_CONNECTION_THROTTLE='Conexión limitada. Espera un momento antes de volver a intentarlo.'

# AuthMe: settings.serverName feeds the {SERVER} token in the welcome text.
ES_SERVER_NAME='Servidor entre amigos'
ES_WELCOME='Bienvenido/a {PLAYER} al servidor {SERVER}

¡Este servidor está protegido con AuthMeReloaded!'

# AuthMe messages_es.yml leftovers (the rest of that file is already Spanish).
ES_REG_ONLY='&f¡Sólo para jugadores registrados! Por favor visita https://mc.chrislabs.net/ para registrarte'
ES_DIALOG_LOGIN_CANCEL='&cHas cancelado el inicio de sesión.'
ES_DIALOG_REG_CANCEL='&cHas cancelado el registro.'

# Floodgate: default locale + the two disconnect reasons.
ES_FLOODGATE_LOCALE='es_ES'
ES_FLOODGATE_INVALID_KEY='Conéctate a través del Geyser oficial.'
ES_FLOODGATE_INVALID_ARGS='Se esperaban {} argumentos, se recibieron {}. ¿Geyser está actualizado?'

# Emitted by run.sh's stop flow (lifecycle code stays in run.sh), which
# sources this file — consumed across files, hence not "unused" here.
# shellcheck disable=SC2034
ES_STOP_ANNOUNCE='El servidor se detiene en 5 segundos...'

# --- helpers ----------------------------------------------------------------

# loc_python <script-args...> — run an embedded python3 patcher. Callers pass
# the leading "-" (read program from stdin) themselves, so it is NOT added
# here — adding it twice made python treat the file path as argv[1] and every
# patcher crash while still exiting 0. Warn (not fatal) if python3 is absent,
# so a host without it still boots the server instead of failing start.
loc_python() {
  if ! command -v python3 >/dev/null 2>&1; then
    echo "warning: python3 not found; skipping Spanish localization." >&2
    return 0
  fi
  python3 "$@"
}

# loc_prop <file> <key> <value> — properties-style KEY=VALUE, one key owned.
loc_prop() {
  local file="$1" key="$2" value="$3"
  mkdir -p "$(dirname "$file")"
  loc_python - "$file" "$key" "$value" <<'PY'
import os, sys
path, key, value = sys.argv[1], sys.argv[2], sys.argv[3]
lines = []
if os.path.exists(path):
    with open(path, encoding='utf-8') as f:
        lines = f.read().splitlines()
prefix = key + '='
for i, line in enumerate(lines):
    if line.startswith(prefix):
        lines[i] = key + '=' + value
        break
else:
    lines.append(key + '=' + value)
with open(path, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines) + '\n')
PY
}

# loc_yaml_set <file> <step> <k1> <v1> [<k2> <v2> ...] — nested YAML scalars.
# <step> is the indent used only when a missing parent chain must be created
# on a file that has no existing children to copy the style from.
loc_yaml_set() {
  local file="$1" step="$2"
  shift 2
  mkdir -p "$(dirname "$file")"
  loc_python - "$file" "$step" "$@" <<'PY'
import os, sys

path = sys.argv[1]
step = int(sys.argv[2])
pairs = sys.argv[3:]
if len(pairs) % 2:
    sys.exit('localize: odd number of key/value arguments')
# Dotted paths arrive from bash as strings; split them into key lists, or
# list('settings.x') explodes into one entry per character and every path
# comparison against the parsed stack silently fails to match.
ops = [(pairs[i].split('.'), pairs[i + 1]) for i in range(0, len(pairs), 2)]

def parse_line(line):
    """(indent, key) for a real mapping entry, else None (comment/blank/value)."""
    if not line.strip() or line.lstrip().startswith('#'):
        return None
    stripped = line.lstrip(' ')
    if ':' not in stripped:
        return None
    key = stripped.split(':', 1)[0]
    if not key or any(c in key for c in ' \t'):
        return None
    if not all(c.isalnum() or c in '_-.' for c in key):
        return None
    return len(line) - len(stripped), key

def yaml_scalar(value):
    return "'" + value.replace("'", "''") + "'"

def find_leaf(lines, keys):
    stack = []
    for i, line in enumerate(lines):
        parsed = parse_line(line)
        if parsed is None:
            continue
        ind, key = parsed
        while stack and stack[-1][0] >= ind:
            stack.pop()
        stack.append((ind, key, i))
        if [s[1] for s in stack] == keys:
            return i, ind
    return None, None

def block_end(lines, idx, indent):
    last = idx
    for j in range(idx + 1, len(lines)):
        line = lines[j]
        if not line.strip():
            continue
        if len(line) - len(line.lstrip(' ')) <= indent:
            break
        last = j
    return last

def drop_value_continuation(lines, i, leaf_ind):
    """Remove the extra lines of a multi-line scalar value that follows line i."""
    j = i + 1
    while j < len(lines):
        line = lines[j]
        if not line.strip() or line.lstrip().startswith('#'):
            break
        if len(line) - len(line.lstrip(' ')) <= leaf_ind:
            break
        j += 1
    del lines[i + 1:j]

def ensure_path(lines, keys, value, step):
    stack, best, best_idx, best_ind = [], 0, -1, 0
    for i, line in enumerate(lines):
        parsed = parse_line(line)
        if parsed is None:
            continue
        ind, key = parsed
        while stack and stack[-1][0] >= ind:
            stack.pop()
        stack.append((ind, key, i))
        ks = [s[1] for s in stack]
        if ks == keys[:len(ks)] and len(ks) > best:
            best, best_idx, best_ind = len(ks), i, ind
    if best == 0:
        insert_at, start_ind, remaining = len(lines), 0, list(keys)
    else:
        insert_at = block_end(lines, best_idx, best_ind) + 1
        child_ind = None
        for j in range(best_idx + 1, insert_at):
            line = lines[j]
            if not line.strip():
                continue
            ind = len(line) - len(line.lstrip(' '))
            if ind > best_ind:
                child_ind = ind
                break
        start_ind = child_ind if child_ind is not None else best_ind + step
        remaining = list(keys[best:])
    new, ind = [], start_ind
    for n, key in enumerate(remaining):
        if n == len(remaining) - 1:
            new.append(' ' * ind + key + ': ' + yaml_scalar(value))
        else:
            new.append(' ' * ind + key + ':')
        ind += step
    lines[insert_at:insert_at] = new

if os.path.exists(path):
    with open(path, encoding='utf-8') as f:
        lines = f.read().splitlines()
else:
    lines = []

for keys, value in ops:
    leaf_i, leaf_ind = find_leaf(lines, keys)
    if leaf_i is None:
        ensure_path(lines, keys, value, step)
        continue
    raw = lines[leaf_i]
    inline = raw.split(':', 1)[1].strip() if ':' in raw else ''
    if not inline:
        sys.stderr.write('localize: skipped %s in %s (not a scalar)\n'
                         % ('.'.join(keys), path))
        continue
    lines[leaf_i] = ' ' * leaf_ind + keys[-1] + ': ' + yaml_scalar(value)
    drop_value_continuation(lines, leaf_i, leaf_ind)

os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
with open(path, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines) + '\n')
PY
}

# loc_write <file> <content> — wholly-owned plain-text file (welcome text).
loc_write() {
  local file="$1" content="$2"
  mkdir -p "$(dirname "$file")"
  printf '%s\n' "$content" > "$file"
}

# --- the public entry point -------------------------------------------------

# LOC_FAILED — set by loc_* on any patcher error so ensure_localization can
# report every failure at once instead of dying on the first one.
LOC_FAILED=0

# loc_try <label> <cmd...> — run a patcher, record failure, never abort.
loc_try() {
  local label="$1"
  shift
  if ! "$@"; then
    echo "error: localization failed: $label" >&2
    LOC_FAILED=1
  fi
}

# ensure_localization <server-dir> — apply every string above to one instance.
# Returns non-zero if any patch failed, but never aborts the caller: a
# cosmetic text bug must not keep the server from starting.
ensure_localization() {
  local dir="${1:?usage: ensure_localization <server-dir>}"
  local authme="$dir/plugins/AuthMe"
  local msg_es="$authme/messages/messages_es.yml"
  LOC_FAILED=0

  # Server list MOTD (Java, and Bedrock through Geyser's MOTD passthrough).
  loc_try "server.properties motd" \
    loc_prop "$dir/server.properties" "motd" "$ES_MOTD"

  # Spigot kick/command messages.
  loc_try "spigot.yml messages" \
    loc_yaml_set "$dir/spigot.yml" 2 \
      messages.whitelist "$ES_MSG_WHITELIST" \
      messages.unknown-command "$ES_MSG_UNKNOWN_CMD" \
      messages.server-full "$ES_MSG_SERVER_FULL" \
      messages.outdated-client "$ES_MSG_OUTDATED_CLIENT" \
      messages.outdated-server "$ES_MSG_OUTDATED_SERVER" \
      messages.restart "$ES_MSG_RESTART"

  # Bukkit shutdown message.
  loc_try "bukkit.yml shutdown-message" \
    loc_yaml_set "$dir/bukkit.yml" 2 \
      settings.shutdown-message "$ES_SHUTDOWN"

  # Paper: denied-command text and the connection-throttle kick.
  loc_try "paper-global.yml messages" \
    loc_yaml_set "$dir/config/paper-global.yml" 2 \
      messages.no-permission "$ES_NO_PERMISSION" \
      messages.kick.connection-throttle "$ES_CONNECTION_THROTTLE"

  # AuthMe server name (the {SERVER} token), the post-login welcome text, and
  # the message language. messagesLanguage is MANAGED here, not left alone: the
  # live instances were hand-set to `es` during add-login-auth, but a fresh
  # AuthMe generates `en`, which would ship English chat on a new instance.
  # perPlayerLocale is pinned true (design D4) so AuthMe's own default can't
  # silently change the policy.
  loc_try "AuthMe serverName + language" \
    loc_yaml_set "$authme/config.yml" 4 \
      settings.serverName "$ES_SERVER_NAME" \
      settings.messagesLanguage "es" \
      settings.perPlayerLocale "true"
  loc_try "AuthMe welcome.txt" \
    loc_write "$authme/welcome.txt" "$ES_WELCOME"

  # AuthMe's Spanish message file: patch only when it already exists, so a
  # fresh instance lets AuthMe extract its own complete file first — a partial
  # pre-seed here would block that extraction and lose the other 178 strings.
  if [ -f "$msg_es" ]; then
    loc_try "AuthMe messages_es.yml" \
      loc_yaml_set "$msg_es" 4 \
        registration.reg_only "$ES_REG_ONLY" \
        dialog.login.canceled "$ES_DIALOG_LOGIN_CANCEL" \
        dialog.register.canceled "$ES_DIALOG_REG_CANCEL"
  fi

  # Floodgate locale + disconnect reasons (no template for this file).
  loc_try "floodgate config.yml" \
    loc_yaml_set "$dir/plugins/floodgate/config.yml" 2 \
      default-locale "$ES_FLOODGATE_LOCALE" \
      disconnect.invalid-key "$ES_FLOODGATE_INVALID_KEY" \
      disconnect.invalid-arguments-length "$ES_FLOODGATE_INVALID_ARGS"

  if [ "$LOC_FAILED" -ne 0 ]; then
    echo "warning: Spanish localization incomplete for $dir (see errors above)." >&2
    return 1
  fi
  echo "localization: Spanish in-game text ensured for $dir"
}

# Standalone use: bash server/scripts/localize.sh <server-dir>
if [ "${BASH_SOURCE[0]:-$0}" = "$0" ]; then
  ensure_localization "${1:?usage: localize.sh <server-dir>}" || exit 1
fi
