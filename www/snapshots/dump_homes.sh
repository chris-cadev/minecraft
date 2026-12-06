#!/usr/bin/env bash
# dump_homes.sh — vuelca SIMPLETP_HOMES a CSV desde una COPIA del .mv.db.
# Nunca abre el archivo vivo (el servidor lo tiene con lock). Usa el H2
# shadeado dentro del simpletp.jar del propio servidor (siempre vigente).
# Uso: dump_homes.sh <mc-dir> <salida.csv>
set -euo pipefail
MC_DIR="${1:?mc dir}"; OUT="${2:?csv out}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cp "$MC_DIR/plugins/SimpleTP/homes.mv.db" "$WORK/homes.mv.db"
H2JAR="${H2JAR:-$MC_DIR/plugins/simpletp.jar}"
[ -f "$H2JAR" ] || { echo "error: no existe $H2JAR" >&2; exit 1; }
java -cp "$H2JAR" com.simpletp.libs.h2.tools.Shell \
  -url "jdbc:h2:$WORK/homes" -user sa \
  -sql "CALL CSVWRITE('$OUT', 'SELECT UUID, NAME, WORLD, X, Y, Z, YAW, PITCH FROM SIMPLETP_HOMES ORDER BY UUID, NAME')" \
  > /dev/null
echo "homes: $(($(wc -l < "$OUT") - 1)) filas -> $OUT"
