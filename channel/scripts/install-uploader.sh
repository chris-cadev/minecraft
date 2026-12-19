#!/usr/bin/env bash
# Instala youtubeuploader en versión fijada, verificando SHA-256 contra el
# checksums.txt publicado en el release. Nunca usa 'latest'.
# Uso: bash channel/scripts/install-uploader.sh
# Overrides de prueba: YOUTUBEUPLOADER_DIR, YOUTUBEUPLOADER_CHECKSUMS
set -euo pipefail

VERSION="1.26.0"
ASSET="youtubeuploader_${VERSION}_Linux_amd64.tar.gz"
BASE="https://github.com/porjo/youtubeuploader/releases/download/v${VERSION}"
CHANNEL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${YOUTUBEUPLOADER_DIR:-${CHANNEL_DIR}/.bin}"
CHECKSUMS_URL="${YOUTUBEUPLOADER_CHECKSUMS:-${BASE}/youtubeuploader_${VERSION}_checksums.txt}"

die() { echo "channel: youtubeuploader: $*" >&2; exit 1; }
command -v curl >/dev/null || die "falta curl"
command -v sha256sum >/dev/null || die "falta sha256sum"
command -v tar >/dev/null || die "falta tar"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

case "$CHECKSUMS_URL" in
  file://*) cp "${CHECKSUMS_URL#file://}" "$tmp/checksums.txt" || die "no se pudo leer checksums.txt ($CHECKSUMS_URL)" ;;
  /*) cp "$CHECKSUMS_URL" "$tmp/checksums.txt" || die "no se pudo leer checksums.txt ($CHECKSUMS_URL)" ;;
  *) curl -fsSL "$CHECKSUMS_URL" -o "$tmp/checksums.txt" || die "no se pudo descargar checksums.txt ($CHECKSUMS_URL)" ;;
esac
curl -fsSL "${BASE}/${ASSET}" -o "$tmp/$ASSET" || die "no se pudo descargar $ASSET"

expected="$(awk -v a="$ASSET" '$2 == a { print $1 }' "$tmp/checksums.txt")"
[ -n "$expected" ] || die "checksums.txt no trae entrada para $ASSET"
actual="$(sha256sum "$tmp/$ASSET" | awk '{ print $1 }')"
[ "$actual" = "$expected" ] || die "SHA-256 no coincide (esperado $expected, obtenido $actual)"

tar -xzf "$tmp/$ASSET" -C "$tmp" youtubeuploader || die "no se pudo extraer youtubeuploader"
mkdir -p "$DEST"
install -m 0755 "$tmp/youtubeuploader" "${DEST}/youtubeuploader"
echo "OK: youtubeuploader ${VERSION} en ${DEST}/youtubeuploader (SHA-256 verificado)"
"${DEST}/youtubeuploader" -version 2>&1 | head -1 || true
