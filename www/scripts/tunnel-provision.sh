#!/usr/bin/env bash
# Provision the Cloudflare tunnel for the www site on labserv001, run from
# the repo host. All effects happen on labserv001 over SSH; secrets are
# created/read server-side and never printed or committed.
#
# Usage: tunnel-provision.sh [--dry-run] [--help]
# Env (mise loads .env; flags win over nothing — env only):
#   LABSERV_HOST/PORT/USER/SSH_KEY (see server/scripts/common.sh)
#   WWW_TUNNEL   (default mc_www, must match `tunnel create`)
#   WWW_HOSTNAME (default mc.chrislabs.net)
#   WWW_TARGET   (default ~/services/net.chrislabs/mc/www on labserv001)
set -euo pipefail
. "$(dirname "$0")/../../server/scripts/common.sh"

: "${WWW_TUNNEL:=mc_www}"
: "${WWW_HOSTNAME:=mc.chrislabs.net}"
: "${WWW_TARGET:=~/services/net.chrislabs/mc/www}"

usage() {
  cat <<EOF
usage: tunnel-provision.sh [--dry-run] [--help]

Provisions tunnel $WWW_TUNNEL + DNS $WWW_HOSTNAME on labserv001 ($WWW_TARGET).
Reuses the account cert.pem from ~/services/net.chrislabs/www/.cloudflare/
(same Cloudflare account); falls back to interactive 'tunnel login' when none.
Secrets stay on labserv001 and are never printed.
EOF
}

DRY_RUN=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "error: unknown flag '$a' (see --help)." >&2; exit 1 ;;
  esac
done

require_remote_vars

remote_script() {
  cat <<EOF
set -euo pipefail
TUNNEL="$WWW_TUNNEL"
HOSTNAME="$WWW_HOSTNAME"
case "$WWW_TARGET" in
  "~/"*) TARGET="\$HOME/${WWW_TARGET:2}" ;;
  "~") TARGET="\$HOME" ;;
  /*) TARGET="$WWW_TARGET" ;;
  *) TARGET="\$HOME/$WWW_TARGET" ;;
esac
REF="\$HOME/services/net.chrislabs/www/.cloudflare/cert.pem"
mkdir -p "\$TARGET/.cloudflare"
# El bind pertenece al uid del contenedor (65532): así 'create' escribe el
# <id>.json y 'login' el cert.pem directo en el bind. Inspección host con sudo.
sudo -n chown -R 65532:65532 "\$TARGET/.cloudflare"
sudo -n chmod 700 "\$TARGET/.cloudflare"
cd "\$TARGET"

# 1. Account certificate: reuse from the sibling site (same account, same host).
# Todo acceso al bind con sudo: ya es 65532:700 y este shell no puede ni listarlo.
if ! sudo -n test -s "\$TARGET/.cloudflare/cert.pem"; then
  if sudo -n test -s "\$REF"; then
    sudo -n cp "\$REF" "\$TARGET/.cloudflare/cert.pem"
    sudo -n chmod 600 "\$TARGET/.cloudflare/cert.pem"
    echo "cert: reused account certificate (server-side copy)."
  else
    echo "ACTION NEEDED: no account certificate found." >&2
    echo "Run (HOME+TUNNEL_ORIGIN_CERT lo escriben en el bind, sin --user root):" >&2
    echo "  ssh -t -p $LABSERV_PORT $LABSERV_USER@$LABSERV_HOST 'cd $WWW_TARGET && docker compose -f docker-compose.yml -f docker-compose.labserv001.yml run --rm cloudflare tunnel login'" >&2
    echo "then rerun this task." >&2
    exit 2
  fi
fi

C() { docker compose -f docker-compose.yml -f docker-compose.labserv001.yml run --rm cloudflare tunnel "\$@" < /dev/null; }
# Notas stdin: 'bash -s' ejecuta este script desde stdin; sin '< /dev/null',
# 'compose run' consumiría el resto del script y bash terminaría en silencio.
# Sin '--user root': el bind ya es 65532 y HOME apunta al bind, así el
# contenedor (uid 65532) lee cert.pem y escribe <id>.json sin fricción.

# 2. Tunnel create (or reuse when the name already exists).
# grep -v '^Container ': 'compose run' avisa a stdout y no debe colarse al ID.
ID="\$(C list 2>/dev/null | grep -v '^Container ' | awk -v n="\$TUNNEL" '\$2==n {print \$1; exit}')"
if [ -z "\$ID" ]; then
  echo "tunnel: creating \$TUNNEL ..."
  C create "\$TUNNEL" >/tmp/mc-tunnel-create.log 2>&1 || { cat /tmp/mc-tunnel-create.log >&2; exit 1; }
  ID="\$(C list 2>/dev/null | grep -v '^Container ' | awk -v n="\$TUNNEL" '\$2==n {print \$1; exit}' || true)"
  if [ -z "\$ID" ]; then ID="\$(grep -v '^Container ' /tmp/mc-tunnel-create.log | awk -v n="\$TUNNEL" '\$2==n {print \$1; exit}' 2>/dev/null || true)"; fi
  echo "tunnel: created \$TUNNEL (id \$ID)."
else
  echo "tunnel: reusing \$TUNNEL (id \$ID)."
fi

# 3. DNS route (tolerant when the CNAME already points at the tunnel).
if C route dns "\$TUNNEL" "\$HOSTNAME" 2>/tmp/mc-tunnel-route.log; then
  echo "dns: routed \$HOSTNAME."
else
  if C info "\$TUNNEL" 2>/dev/null | grep -q "\$HOSTNAME"; then
    echo "dns: route for \$HOSTNAME already present (kept)."
  else
    cat /tmp/mc-tunnel-route.log >&2; exit 1
  fi
fi

# 4. Ingress config (0600; secrets never echoed; sudo: el bind es 65532:700).
# add-bluemap-mapa: el túnel apunta a Caddy (único ingress: `/` → www,
# `/mapa/*` → BlueMap). Rollback: volver a http://www:4321 y rerun.
sudo -n tee "\$TARGET/.cloudflare/config.yml" > /dev/null <<YML
tunnel: \$ID
credentials-file: /home/nonroot/.cloudflared/\$ID.json
ingress:
  - hostname: \$HOSTNAME
    service: http://caddy:80
  - service: http_status:404
YML
# Propiedad 65532 en todo el bind: 'tunnel run' (mismo uid) lee config+creds.
sudo -n chown -R 65532:65532 "\$TARGET/.cloudflare"
sudo -n chmod 700 "\$TARGET/.cloudflare"
# find (no glob): el dir ya es 65532:700 y este shell no puede expandir '*'.
sudo -n find "\$TARGET/.cloudflare" -type f -exec chmod 600 {} +
grep -q '^WWW_TUNNEL=' .env 2>/dev/null || echo "WWW_TUNNEL=\$TUNNEL" >> .env

# 5. Verify (redacted: names/ids only, never file contents; sudo: el bind es 65532:600).
C info "\$TUNNEL" 2>&1 | head -20
echo "--- config (redacted) ---"
sudo -n sed 's/\(tunnel: \).*/\1<SET>/; s#\(credentials-file: \).*#\1<SET>#' "\$TARGET/.cloudflare/config.yml"
sudo -n ls -la "\$TARGET/.cloudflare/"
EOF
}

if [ "$DRY_RUN" -eq 1 ]; then
  echo "# dry-run: no changes. Planned remote steps on $LABSERV_USER@$LABSERV_HOST:$LABSERV_PORT"
  remote_script
  exit 0
fi

remote_script | ssh_remote "bash -s"
echo "ok: tunnel $WWW_TUNNEL provisioned for $WWW_HOSTNAME."
