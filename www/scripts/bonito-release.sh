#!/usr/bin/env bash
# Arma la instancia Prism "Minecraft bonito" y la publica como GitHub Release.
# Limpia todo lo personal/LAN de una copia (nunca toca tu instancia de juego),
# cura servers.dat con las direcciones públicas y sube el .zip con `gh`.
#
# Usage: bonito-release.sh --tag <tag> [--repo <owner/repo>] [--dry-run] [--help]
#   --tag      etiqueta del release, ej. otro-server-bonito-26.3-v1 (requerido salvo --help)
#   --repo     repo destino (defecto: el remoto origin; si no hay, gh lo pide)
#   --dry-run  arma y verifica todo sin crear el release (imprime URL, peso y SHA256)
#
# Env overrides (defectos = las públicas de SERVERS_JSON):
#   BONITO_INSTANCE   ruta de la instancia Prism origen (defecto: ~/.local/share/PrismLauncher/instances/26.3)
#   BONITO_WORKDIR    carpeta de trabajo (defecto: /tmp/opencode/bonito-export)
#   BONITO_SRV1_NAME / BONITO_SRV1_ADDR, BONITO_SRV2_NAME / BONITO_SRV2_ADDR
set -euo pipefail

TAG=""
REPO=""
DRY_RUN=0

usage() {
  sed -n '2,12p' "$0" | sed 's/^# //;s/^#//'
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag) TAG="${2:-}"; shift 2 ;;
    --repo) REPO="${2:-}"; shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "error: flag desconocida: $1" >&2; usage >&2; exit 1 ;;
  esac
done

if [[ -z "$TAG" ]]; then
  echo "error: falta --tag (ej. --tag otro-server-bonito-26.3-v1)" >&2
  exit 1
fi

INSTANCE="${BONITO_INSTANCE:-$HOME/.local/share/PrismLauncher/instances/26.3}"
WORKDIR="${BONITO_WORKDIR:-/tmp/opencode/bonito-export}"
SRV1_NAME="${BONITO_SRV1_NAME:-Otro Server · Supervivencia}"
SRV1_ADDR="${BONITO_SRV1_ADDR:-stallion-hard.tun.ply.gg:25565}"
SRV2_NAME="${BONITO_SRV2_NAME:-Otro Server · Creativo}"
SRV2_ADDR="${BONITO_SRV2_ADDR:-stallion-weeks.tun.ply.gg:25565}"

[[ -d "$INSTANCE/minecraft" ]] || { echo "error: no existe la instancia: $INSTANCE" >&2; exit 1; }
command -v gh >/dev/null || { echo "error: falta gh (GitHub CLI)" >&2; exit 1; }
command -v python3 >/dev/null || { echo "error: falta python3 (para curar servers.dat)" >&2; exit 1; }
command -v zip >/dev/null || { echo "error: falta zip" >&2; exit 1; }

STAGE="$WORKDIR/instancia"
ZIP="$WORKDIR/otro-server-bonito-$TAG.zip"

rm -rf "$WORKDIR"
mkdir -p "$STAGE"
cp -r "$INSTANCE/instance.cfg" "$INSTANCE/mmc-pack.json" "$INSTANCE/minecraft" "$STAGE/"

# Cura servers.dat (NBT sin comprimir) con las dos direcciones públicas.
SRV1_NAME="$SRV1_NAME" SRV1_ADDR="$SRV1_ADDR" SRV2_NAME="$SRV2_NAME" SRV2_ADDR="$SRV2_ADDR" \
STAGE_DAT="$STAGE/minecraft/servers.dat" python3 - <<'EOF'
import os, struct
def wstr(s):
    b = s.encode('utf-8')
    return struct.pack('>H', len(b)) + b
servers = [(os.environ['SRV1_NAME'], os.environ['SRV1_ADDR']),
           (os.environ['SRV2_NAME'], os.environ['SRV2_ADDR'])]
out = b'\x0a' + struct.pack('>H', 0)
out += b'\x09' + wstr('servers') + b'\x0a' + struct.pack('>i', len(servers))
for name, ip in servers:
    out += b'\x08' + wstr('name') + wstr(name)
    out += b'\x08' + wstr('ip') + wstr(ip)
    out += b'\x01' + wstr('hidden') + b'\x00'
    out += b'\x00'
out += b'\x00'
open(os.environ['STAGE_DAT'], 'wb').write(out)
EOF

# Higiene: fuera LAN, cachés, logs y archivos personales.
MCD="$STAGE/minecraft"
rm -rf "$MCD/Distant_Horizons_server_data" "$MCD/logs" "$MCD/cache" "$MCD/.cache" \
  "$MCD/crash-reports" "$MCD/screenshots" "$MCD/usercache.json" \
  "$MCD/servers.dat_old" "$MCD/realms_persistence.json" \
  "$MCD/command_history.txt" "$MCD/options.txt.bak-vanilla-"* "$MCD/downloads"

# Verificación de higiene (falla antes de empaquetar).
if strings "$MCD/servers.dat" | grep -q "192\.168\|LAN SMP\|LAN CMP"; then
  echo "error: servers.dat aún trae LAN o IPs privadas" >&2
  exit 1
fi
if [[ -d "$MCD/Distant_Horizons_server_data" || -e "$MCD/usercache.json" ]]; then
  echo "error: quedaron datos LAN o personales en el stage" >&2
  exit 1
fi
if find "$MCD" -name "*.sqlite" | grep -q .; then
  echo "error: quedaron .sqlite personales (caché de Distant Horizons)" >&2
  exit 1
fi

# Empaqueta tal como lo espera Prism al importar (instance.cfg al raíz).
rm -f "$ZIP"
(cd "$STAGE" && zip -qr "$ZIP" instance.cfg mmc-pack.json minecraft)
SIZE=$(du -h "$ZIP" | cut -f1)
SHA=$(sha256sum "$ZIP" | cut -d' ' -f1)

REPO_ARGS=()
if [[ -n "$REPO" ]]; then REPO_ARGS=(--repo "$REPO"); fi
echo "zip:  $ZIP ($SIZE)"
echo "sha256: $SHA"
echo "tag:  $TAG"

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "[dry-run] no se creó el release. Para publicar:"
  echo "  $0 --tag $TAG ${REPO:+--repo $REPO }"
  exit 0
fi

gh release create "$TAG" "$ZIP" "${REPO_ARGS[@]}" \
  --title "Minecraft bonito $TAG (Prism, Java 26.3)" \
  --notes "Instancia Prism lista para importar: Sodium + Iris + Distant Horizons + Faithful 32x + shaders, con Otro Server ya agregado. Opcional y tal cual, sin soporte: si algo falla sigue la guía normal. SHA256: $SHA"
echo "publicado. Pega esta URL + peso ($SIZE) en la página /bonito."
