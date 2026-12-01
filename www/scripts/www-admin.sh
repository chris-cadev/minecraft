#!/usr/bin/env bash
# Admin credentials for the www panel on labserv001.
#   show         — print ADMIN_USER from the remote production .env and whether
#                  a password hash is set. The plaintext password is NEVER
#                  stored anywhere (only its SHA-256), so it cannot be shown.
#   set-password — prompt for a new password (twice, hidden), store its
#                  SHA-256 as ADMIN_PASSWORD_HASH in the remote .env (backup
#                  first), recreate www so it picks it up, and verify health.
#   tunnel         — ensure admin is up on labserv001, open a background SSH
#                  tunnel (local 8081 -> remote 8081) and print the local link.
#   tunnel-stop    — close the background SSH tunnel to the admin panel.
#
# Usage: www-admin.sh show|set-password|tunnel|tunnel-stop [--help]
set -euo pipefail
. "$(dirname "$0")/../../server/scripts/common.sh"

: "${WWW_TARGET:=~/services/net.chrislabs/mc/www}"
# ADMIN_LOCAL_PORT (default 8081) llega del .env raíz vía common.sh; define
# el puerto local del túnel en cmd_tunnel/cmd_tunnel_stop.

usage() {
  cat <<EOF
usage: www-admin.sh show|set-password|tunnel|tunnel-stop

  show          muestra ADMIN_USER configurado en labserv001 (y si hay hash;
                el password en texto plano no existe: solo su SHA-256).
  set-password  cambia el password en labserv001 (pide el nuevo dos veces,
                guarda su SHA-256 en el .env remoto y recrea www).
  tunnel        levanta admin en labserv001 si hace falta, abre el túnel SSH
                en segundo plano y muestra el link local al panel.
  tunnel-stop   cierra el túnel SSH al panel (mata el forward del puerto local).
EOF
}

case "${1:-}" in
  -h|--help) usage; exit 0 ;;
  show|set-password|tunnel|tunnel-stop) CMD="$1" ;;
  *) usage >&2; exit 1 ;;
esac

case "$WWW_TARGET" in
  "~/"*) WWW_REMOTE="$HOME/${WWW_TARGET:2}" ;;
  "~") WWW_REMOTE="$HOME" ;;
  /*) WWW_REMOTE="$WWW_TARGET" ;;
  *) WWW_REMOTE="$HOME/$WWW_TARGET" ;;
esac

cmd_show() {
  local remote
  remote=$(cat <<'EOF'
ENV_FILE="@@WWW_REMOTE@@/.env"
[ -f "$ENV_FILE" ] || { echo "error: no existe $ENV_FILE en labserv001" >&2; exit 1; }
line=$(grep -E '^(export )?ADMIN_USER=' "$ENV_FILE" | tail -n 1)
user=$(printf '%s' "$line" | sed -E 's/^(export )?ADMIN_USER=//; s/^"//; s/"$//')
[ -n "$user" ] || { echo "error: ADMIN_USER vacío o ausente en $ENV_FILE" >&2; exit 1; }
if grep -Eq '^(export )?ADMIN_PASSWORD_HASH=[^#[:space:]].*' "$ENV_FILE"; then hp="configurado"; else hp="NO CONFIGURADO"; fi
echo "admin user (labserv001): $user"
echo "password hash: $hp (el password en texto plano no existe: solo su SHA-256)"
EOF
  )
  remote="${remote//@@WWW_REMOTE@@/$WWW_REMOTE}"
  ssh_remote "$remote"
}

cmd_set_password() {
  local pw1 pw2 hash remote
  printf 'Nuevo password de admin: ' >&2; stty -echo; IFS= read -r pw1; stty echo; printf '\n' >&2
  printf 'Repite el password: ' >&2; stty -echo; IFS= read -r pw2; stty echo; printf '\n' >&2
  [ -n "$pw1" ] || { echo "error: password vacío, abortado." >&2; exit 1; }
  [ "$pw1" = "$pw2" ] || { echo "error: no coinciden, abortado." >&2; exit 1; }
  if [ "${#pw1}" -lt 8 ]; then
    printf 'aviso: menos de 8 caracteres. ¿Continuar? [s/N] ' >&2; IFS= read -r ok
    case "$ok" in s|S|s[ií]) ;; *) echo "abortado." >&2; exit 1 ;; esac
  fi
  hash=$(printf '%s' "$pw1" | sha256sum | cut -d' ' -f1)
  unset pw1 pw2
  remote=$(cat <<'EOF'
set -e
ENV_FILE="@@WWW_REMOTE@@/.env"
[ -f "$ENV_FILE" ] || { echo "error: no existe $ENV_FILE en labserv001" >&2; exit 1; }
cp -p "$ENV_FILE" "$ENV_FILE.bak-$(date +%Y%m%d-%H%M%S)"
if grep -Eq '^(export )?ADMIN_PASSWORD_HASH=' "$ENV_FILE"; then
  sed -Ei 's/^(export )?ADMIN_PASSWORD_HASH=.*/ADMIN_PASSWORD_HASH=@@HASH@@/' "$ENV_FILE"
else
  printf '\nADMIN_PASSWORD_HASH=@@HASH@@\n' >> "$ENV_FILE"
fi
grep -Eq '^ADMIN_PASSWORD_HASH=[0-9a-f]{64}$' "$ENV_FILE" || { echo "error: el hash no quedó bien escrito" >&2; exit 1; }
echo "env actualizado (backup .env.bak-*)."
cd "@@WWW_REMOTE@@" && docker compose -f docker-compose.yml -f docker-compose.labserv001.yml up -d --force-recreate www
for i in $(seq 1 12); do
  st=$(docker inspect net_chrislabs_mc-www-1 --format '{{.State.Health.Status}}' 2>/dev/null || echo unknown)
  [ "$st" = "healthy" ] && { echo "www healthy con el nuevo password."; exit 0; }
  sleep 5
done
echo "aviso: www no llegó a healthy; revisa con: docker inspect net_chrislabs_mc-www-1" >&2
exit 1
EOF
  )
  remote="${remote//@@WWW_REMOTE@@/$WWW_REMOTE}"
  remote="${remote//@@HASH@@/$hash}"
  ssh_remote "$remote"
}

cmd_tunnel() {
  local port="${ADMIN_LOCAL_PORT:-8081}" st i key
  # 1. admin (+ applier por dependencia) arriba en labserv001 (idempotente).
  ssh_remote "cd '$WWW_REMOTE' && docker compose -f docker-compose.yml -f docker-compose.labserv001.yml up -d admin >/dev/null && echo 'admin: contenedor al día en labserv001.'"
  # 2. si el puerto local ya responde, no duplicar el túnel.
  if curl -s -m 5 -o /dev/null "http://127.0.0.1:$port/admin"; then
    echo "túnel ya activo (algo responde en 127.0.0.1:$port)."
  else
    key="$SSH_KEY"
    case "$key" in
      "~/"*) key="$HOME/${key:2}" ;;
      "~") key="$HOME" ;;
    esac
    ssh -fN -p "$LABSERV_PORT" -i "$key" -o ConnectTimeout=10 -o ExitOnForwardFailure=yes \
      -L "$port:127.0.0.1:8081" "$LABSERV_USER@$LABSERV_HOST"
    for i in $(seq 1 6); do
      curl -s -m 3 -o /dev/null "http://127.0.0.1:$port/admin" && break
      sleep 2
    done
    curl -s -m 5 -o /dev/null "http://127.0.0.1:$port/admin" \
      || { echo "error: el túnel no responde en 127.0.0.1:$port" >&2; exit 1; }
    echo "túnel abierto en segundo plano."
  fi
  echo ""
  echo "  panel: http://127.0.0.1:$port/admin"
  echo "  user:  $(cmd_show_user)"
  echo ""
  echo "para cerrar el túnel:"
  echo "  mise run www:admin-tunnel-stop"
}

cmd_tunnel_stop() {
  local port="${ADMIN_LOCAL_PORT:-8081}" match
  match="-L $port:127.0.0.1:8081"
  if pgrep -f -- "$match" >/dev/null; then
    pkill -f -- "$match"
    sleep 1
  fi
  if curl -s -m 5 -o /dev/null "http://127.0.0.1:$port/admin"; then
    echo "aviso: 127.0.0.1:$port sigue respondiendo (¿otra sesión SSH con el forward abierto?)." >&2
    exit 1
  fi
  echo "túnel cerrado (puerto $port libre)."
}

cmd_show_user() {
  local remote
  remote=$(cat <<'EOF'
ENV_FILE="@@WWW_REMOTE@@/.env"
grep -E '^(export )?ADMIN_USER=' "$ENV_FILE" | tail -n 1 | sed -E 's/^(export )?ADMIN_USER=//; s/^"//; s/"$//'
EOF
  )
  ssh_remote "${remote//@@WWW_REMOTE@@/$WWW_REMOTE}"
}

case "$CMD" in
  show) cmd_show ;;
  set-password) cmd_set_password ;;
  tunnel) cmd_tunnel ;;
  tunnel-stop) cmd_tunnel_stop ;;
esac
