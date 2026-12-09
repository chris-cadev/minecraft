# Tasks

## 1. Quitar file-first (A)

- [x] 1.1 Eliminar `cmd_sync`, `WHITELIST_FILE` y rama `sync` de `server/scripts/whitelist.sh` (incluido `usage()`) y verificar `bash -n server/scripts/whitelist.sh` y `--help` sin mención a sync.
- [x] 1.2 Quitar `whitelist:sync` + `creative:whitelist:sync` de `mise.toml`, limpiar `WHITELIST_FILE` muerto en tasks creative y verificar `mise tasks` lista 12 tasks whitelist sin sync.
- [x] 1.3 Borrar `server/whitelist.creative.json` y verificar `git status` sin archivos `server/whitelist*.json`.

## 2. Quitar reconcile CLI→DB (B)

- [x] 2.1 Eliminar `reconcile_db()` y sus 4 call-sites en `add`/`remove` (dry-run + post-confirm) de `whitelist.sh`, dejando el grep de confirmación solo como reporte, y verificar `bash -n` + dry-run `add`/`remove` muestra solo línea consola sin SQL.
- [x] 2.2 Quitar `WL_DB_PATH` de `server/scripts/common.sh` + bloque `.env.example` y borrar `server/scripts/sqlite-reconcile.py`, y verificar `grep -rn WL_DB_PATH|sqlite-reconcile` solo toca este change/docs históricos.
- [x] 2.3 Documentar el disclaimer "CLI no toca solicitudes" en `/admin` o RUNBOOK (CLI revoke → cerrar manual en `/admin`) y verificar el texto existe y nombra el flujo manual.

## 3. Docs, specs e integración

- [x] 3.1 Actualizar `README.md` (quitar filas `sync` + reconcile) y `docs/RUNBOOK.md` (file-first + sección reconcile → nota directo + `reload` remoto con loop `add` como reemplazo masivo) y verificar cada comando documentado corre como escrito.
- [x] 3.2 Verificación viva en labserv001: `add`+`remove` de nick de prueba en survival y creative, confirmar juego cambia (vía `list`), DB intacta y `list` cruzada sin contaminación, dejando cero filas de prueba.
