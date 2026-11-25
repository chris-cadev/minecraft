# Proposal

## Why

La whitelist tiene hoy tres fuentes que dicen "quién tiene acceso" (archivos en repo, `whitelist.json` remoto + memoria Paper, y SQLite `requests`) y se desincronizan: `server/whitelist.json` (survival) ni existe y `whitelist:sync` ya está roto para survival, mientras el reconcile CLI→DB acopla el juego al workflow del admin y fija `bedrock:false`. Fuente única = Paper por instancia; SQLite queda como log de workflow.

## What Changes

- **BREAKING** Eliminar el flujo file-first: `whitelist:sync` + `creative:whitelist:sync`, `cmd_sync` + `WHITELIST_FILE` en `whitelist.sh`, `server/whitelist.creative.json` (y confirmar ausencia de `server/whitelist.json`). `add/remove/list/reload/on/off` quedan como thin wrapper directo a consola tmux por instancia.
- **BREAKING** Retirar el reconcile CLI→SQLite: `reconcile_db()` + call-sites en `add/remove` (incluido dry-run SQL), `WL_DB_PATH` (`common.sh`, `.env.example`), `server/scripts/sqlite-reconcile.py` (huérfano). CLI solo toca juego; `/admin` + applier siguen siendo los únicos escritores de DB.
- Docs: README (filas `sync` + reconcile), RUNBOOK (file-first + sección reconcile → nota "CLI es directo, no toca solicitudes; si revocás por CLI cerralo en `/admin`"), `usage()` de `whitelist.sh`.
- `reload` se mantiene (relee el `whitelist.json` remoto que Paper posee), pero rewordingeado a "archivo remoto", no repo.
- `deploy.sh` sin cambios (ya excluye `whitelist*.json`).

## Capabilities

### New Capabilities

- Ninguna — es reducción/supersede, no comportamiento nuevo.

### Modified Capabilities

- `whitelist`: quitar requisito file-first/sync; `reload` opera sobre archivo remoto; CLI es solo-consola por instancia.
- `whitelist-sqlite`: retirar requisito de reconcile desde CLI (**supersede**: SQLite pasa a log de workflow escrito solo por `/admin`+applier; cambios CLI no se reflejan).

## Impact

- Código: `mise.toml` (14 tasks → 12), `server/scripts/whitelist.sh`, `server/scripts/common.sh`, borrar `server/scripts/sqlite-reconcile.py` + `server/whitelist.creative.json`, `.env.example`, `README.md`, `docs/RUNBOOK.md`.
- Specs: delta en `whitelist`, retiro de `whitelist-sqlite`.
- Sin cambios: `applier.py`, `instances.map`, `www/*`, consola Paper, `deploy.sh`.
- Operativa: altas masivas vía `sync` se pierden (reemplazo: loop de `add`); `/admin` puede mostrar `approved+applied` rancio tras un `remove` por CLI (aceptado, con disclaimer).
