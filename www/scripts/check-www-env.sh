#!/usr/bin/env bash
# Fail-fast check for the www production env (labserv001 target dir).
# Usage: check-www-env.sh <env-file>
# Prints only the NAMES of missing/empty variables (never values) and exits 1.
set -u
ENV_FILE="${1:?usage: check-www-env.sh <env-file>}"
REQUIRED="SERVERS_JSON ADMIN_USER ADMIN_PASSWORD_HASH APPLIER_TOKEN"
missing=()
for v in $REQUIRED; do
  # Match KEY=<non-empty, non-comment> ; leading 'export ' tolerated.
  if ! grep -Eq "^(export )?${v}=[^#[:space:]].*" "$ENV_FILE" 2>/dev/null; then
    missing+=("$v")
  fi
done
if [ "${#missing[@]}" -gt 0 ]; then
  echo "error: faltan variables requeridas en $ENV_FILE: ${missing[*]}" >&2
  exit 1
fi
echo "ok: env completo ($ENV_FILE)"
