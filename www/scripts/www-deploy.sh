#!/usr/bin/env bash
# Deploy the www stack to labserv001's tunnel target dir, run from the repo host.
# Syncs compose files (never .cloudflare/, never secrets), fail-fasts on the
# remote production env, then pulls and starts www + www_cloudflare only.
#
# Usage: www-deploy.sh [--dry-run] [--help]
set -euo pipefail
. "$(dirname "$0")/../../server/scripts/common.sh"

: "${WWW_TARGET:=~/services/net.chrislabs/mc/www}"

usage() {
  cat <<EOF
usage: www-deploy.sh [--dry-run] [--help]

Syncs www compose files to $LABSERV_USER@$LABSERV_HOST:$WWW_REMOTE, checks the
remote production env (fail fast, names missing vars, never prints values),
then 'pull' + 'up -d www www_cloudflare'. Secrets stay on labserv001.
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
REPO_WWW="$REPO_ROOT/www"
case "$WWW_TARGET" in
  "~/"*) WWW_REMOTE="$HOME/${WWW_TARGET:2}" ;;
  "~") WWW_REMOTE="$HOME" ;;
  /*) WWW_REMOTE="$WWW_TARGET" ;;
  *) WWW_REMOTE="$HOME/$WWW_TARGET" ;;
esac

if [ "$DRY_RUN" -eq 1 ]; then
  echo "# dry-run: no changes."
  echo "# 1. scp $REPO_WWW/docker-compose.yml $REPO_WWW/docker-compose.labserv001.yml -> $LABSERV_USER@$LABSERV_HOST:$WWW_REMOTE/"
  echo "# 2. ssh: cd $WWW_REMOTE && ./check-www-env.sh .env && compose pull www www_cloudflare && compose up -d --force-recreate www www_cloudflare"
  exit 0
fi

scp -P "$LABSERV_PORT" -o BatchMode=yes -o ConnectTimeout=10 \
  "$REPO_WWW/docker-compose.yml" "$REPO_WWW/docker-compose.labserv001.yml" \
  "$LABSERV_USER@$LABSERV_HOST:$WWW_REMOTE/"
echo "sync: compose files updated on labserv001."

ssh_remote "cd '$WWW_REMOTE' && ./check-www-env.sh .env && docker compose -f docker-compose.yml -f docker-compose.labserv001.yml pull www www_cloudflare && docker compose -f docker-compose.yml -f docker-compose.labserv001.yml up -d --force-recreate www www_cloudflare"
echo "deploy: www + www_cloudflare up on labserv001."
