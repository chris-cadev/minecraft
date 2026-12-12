#!/usr/bin/env bash
# Abre la TUI del canal (Ink + bun, backend python vía PDM). Uso: pick.sh [upload|manage|prep]
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -d .venv ]; then
  echo "channel: primera vez — instalando deps python (pdm install)..." >&2
  pdm install
fi
cd tui
if [ ! -d node_modules ]; then
  echo "channel: primera vez — instalando deps (bun install)..." >&2
  bun install
fi
exec pdm run bun run src/index.tsx "$@"
