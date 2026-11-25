# Design

## Context

See proposal.md (Why). Current state: `whitelist.sh` (214 líneas) tiene `cmd_sync` + `reconcile_db()` con gate por grep de confirmación Paper, `WL_DB_PATH` en `common.sh`/`.env.example`, `sqlite-reconcile.py` desplegado vía `deploy.sh` (rsync incluye `*.py`), y specs durables `whitelist` + `whitelist-sqlite`. `deploy.sh:41` ya excluye `whitelist*.json`.

## Goals / Non-Goals

**Goals:**
- CLI por instancia como thin wrapper a `tmux send-keys` sin estado local ni DB.
- SQLite como log de workflow (solo `/admin`+applier escriben).
- Docs y specs que no prometan `sync` ni reconcile.

**Non-Goals:**
- Endpoint de lectura viva en applier (`GET /list`) — eso sería C/read-through, fuera de A+B.
- Soporte `fwhitelist`/Bedrock en CLI — gap heredado, no se toca aquí.
- Cambios en `www/*`, `applier.py`, `instances.map`.

## Decisions

### 1. Borrar, no deprecar, el file-first
Quitar `cmd_sync`, `WHITELIST_FILE`, los 2 tasks `*:sync`, `server/whitelist.creative.json` y filas docs. Rationale: `server/whitelist.json` ni existe (sync survival ya roto); Paper es único escritor de su `whitelist.json` remoto. Alternative (arreglar survival creando el archivo): rechazada — perpetúa la copia. `reload` se mantiene porque relee el archivo remoto que Paper posee.

### 2. Quitar `reconcile_db` + `WL_DB_PATH` + `sqlite-reconcile.py`
Rationale: elimina el gate frágil por grep ("Added.../Removed...") como decisor de escritura DB, el `bedrock:false` fijo que mismatch con applier, y la pieza remota `sqlite-reconcile.py`. CLI pasa a juego-solo; el aviso `(note: skipping...)` desaparece con la var. Alternative (mantener reconcile solo para `add`): rechazada — mantiene el acoplamiento juego↔workflow que A+B quiere romper.

### 3. `whitelist-sqlite` se retira como spec
Delta con 3×REMOVED + Reason/Migration; el change declara supersede. Rationale: `openspec validate` exige delta por capability listada; retirar requisitos es el mecanismo de archivo. No se toca `openspec/specs/` a mano — lo hace el archive.

## Risks / Trade-offs

- [`/admin` rancio tras CLI remove] → Mitigation: disclaimer en `/admin` + RUNBOOK ("cerralo manual en `/admin`"); retry/reopen siguen funcionando.
- [Pérdida de altas masivas vía `sync`] → Mitigation: documentar loop de `add` como reemplazo; aceptar lentitud a cambio de verdad única.
- [`add/remove` aún dependen del grep de confirmación para reportar éxito] → Mitigation: mantener el grep solo como reporte (no como gate DB); si Paper cambia el mensaje, el fallo es visible en `logs`, no corrupción silenciosa.
- [Dry-run cambia (sin SQL)] → Mitigation: actualizar docs/tests que afirmen SQL; dry-run pasa a solo línea consola.

## Migration Plan

1. Un solo change, 2 pasos: (A) quitar sync, (B) quitar reconcile; `mise tasks` 14→12; `bash -n whitelist.sh`; dry-run `add/remove/list` en ambas instancias.
2. Vivo: `add`+`remove` de nick de prueba en survival y creative, confirmar juego cambia y DB no; borrar filas de prueba vía `/admin`.
3. Rollback: revert del change (restaura sync+reconcile); sin migración de datos (solo borrado de archivos/var, DB intacta).

## Open Questions

- Ninguna que bloquee specs o tasks. Queda fuera: ¿export solo-lectura server→repo para backup? Decidido no (duplica), salvo que el operador lo pida después.
