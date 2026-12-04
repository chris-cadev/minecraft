#!/usr/bin/env bash
# Abre la TUI del canal (Ink + bun). Uso: pick.sh [upload|manage|prep]
set -euo pipefail
cd "$(dirname "$0")/../tui"
if [ ! -d node_modules ]; then
  echo "channel: primera vez — instalando deps (bun install)..." >&2
  bun install
fi
exec bun run src/index.tsx "$@"
