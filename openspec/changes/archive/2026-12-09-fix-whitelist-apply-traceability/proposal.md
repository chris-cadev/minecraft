# Proposal

## Why

Aprobar desde `/admin/` falla de formas que hoy no se pueden diagnosticar: el error es una página plana 400/403 o una píldora "Error" sin detalle, y el comando real que se envía al juego diverge entre `www -> applier.py (RCON)` y `laptop -> whitelist.sh (tmux + extras)`. Sin trazabilidad no sabemos si falló el CSRF, el backend, el token, RCON o el texto de confirmación de Paper/Floodgate.

## What Changes

- Toda decisión del admin (`decide / retry / reopen / chat`) deja rastro observable: qué id/nick/instancia, qué comando se intentó, qué respondió el juego/applier y por qué falló, visible en UI y en log de servidor.
- El approve de whitelist deja de ser "ciego": preserva `apply_target` aun en error, muestra el comando manual equivalente siempre, hace el reintento posible y vuelve idempotente el doble-clic (segundo POST igual -> 303, no 400).
- Se reconcilia el contrato del comando whitelist entre `applier.py` y `whitelist.sh`: misma resolución Java vs Bedrock (incl. prefijo `.` Floodgate), mismo criterio de confirmación, y regla explícita para `ONLINE_MODE=off` (fix offline UUID + reload) en ambos caminos o documentado como diferencia intencional.
- Se corrige documentación fosilizada (`tmux send-keys` en docstring de `applier.py` e `instances.map`) para que describa RCON como transporte real del applier.
- Sin cambios de auth: Basic + CSRF + chequeo Origin se mantienen; solo cambia el mensaje/log cuando rechazan.

## Capabilities

### New Capabilities

- `whitelist-apply-traceability`: resultado observable y reintentable de cada apply del admin (estado, detalle, comando manual, idempotencia y logging sin secretos).

### Modified Capabilities

- `www-whitelist`: la aprobación ya no es "solo cambia SQLite sin tocar el juego" — ahora intenta el apply vía applier y expone su resultado; el rechazo sigue sin tocar el juego.
- `whitelist`: el transporte y la semántica del comando (`whitelist add` / `fwhitelist add`) quedan definidos por contrato compartido (RCON vs tmux, confirmación Paper/Floodgate, offline UUID, dot-prefix), no por cada script por separado.

## Impact

- Afecta `www/src/pages/api/admin/decide.ts`, `retry.ts`, `chat.ts`, `reopen.ts`, `www/src/lib/applier.ts`, `www/src/lib/db.ts`, `www/src/pages/admin/index.astro` (columna Aplicado/Nota + `ManualCmd`), `server/scripts/applier.py`, `server/scripts/whitelist.sh`, `instances.map` / `rcon.map` docs.
- APIs: mismos endpoints y redirects 303; solo cambian cuerpos de error 400/403 (más contexto, sin secretos) y notas guardadas.
- Sin migración destructiva: columnas `apply_state` / `apply_target` / `note` ya existen; el cambio es preservarlas y pintarlas.
