#!/usr/bin/env bash
# snapshot-run.sh — corre en labserv001 vía cron (03:30 America/Tijuana):
# un run del snapshot-svc contra Caddy (red interna) y guarda en /archivo.
# Instalación (una vez, en labserv001):
#   (crontab -l 2>/dev/null; echo "30 3 * * * $HOME/services/net.chrislabs/mc/www/snapshot-run.sh >> $HOME/services/net.chrislabs/mc/www/snapshot-cron.log 2>&1") | crontab -
# Requiere imagen mc-snapshot publicada: mise run www:build && mise run www:push
set -euo pipefail
cd "$(dirname "$0")"
FECHA="$(TZ=America/Tijuana date +%F)"
echo "== snapshot $FECHA $(date -u +%FT%TZ) =="
SNAPSHOT_FECHA="$FECHA" docker compose -f docker-compose.yml -f docker-compose.labserv001.yml \
  run --rm snapshot-svc
echo "== ok $FECHA =="
