# QA Offline Skins — runbook de verificación diferida

Aceptados pendientes de corroboración en vivo el 2026-12-11 (tasks 4.2, 4.3 de
`add-offline-skins`). Estructura Diátaxis: cada procedimiento es un
**how-to** (pasos para una meta), el anexo final es **referencia** (comandos y
patrones exactos). La **explicación** de por qué existe cada check va en una
línea antes de sus pasos.

> Estado real al aceptar: skins offline visibles para premium y no-premium
> (firmado por owner el 2026-12-11); rechazo pre-AuthMe a nick no whitelisteado
> comprobado con otras pruebas; Bedrock mutuo pendiente de corroboración por
> QA/jugadores; backup pre-wipe asumido restaurable vía Backuper.

## Precondiciones (todas las pruebas)

1. Servidor survival arriba con el build actual (`SkinsRestorer enabled` en log, `online-mode=false` efectivo).
2. Dos cuentas Java: A = premium whitelisteado, B = no-premium con el mismo nick de una cuenta premium existente (launcher offline, nick EXACTO con mayúsculas).
3. Para How-to 3: una cuenta Bedrock por Geyser/Floodgate.
4. Para How-to 4: un nick NO whitelisteado (Java u offline).
5. Acceso a consola (tmux `minecraft`) solo para el operador en How-to 5 y referencia; los How-tos 1-4 los puede correr cualquier jugador + un testigo.

## How-to 1 — Premium sin regresión

Por qué: al abrir a no-premium no debimos romper a los premium que ya jugaban; si esto falla, el corte no sirve.

1. Entra con A (premium whitelisteado) y haz `/login <password>`.
2. Pide a un testigo Java que te mire: confirma que ve tu skin Mojang, no Steve/Alex.
3. Muévete y chatea normal: confirma que no quedas en limbo tras `/login`.

## How-to 2 — No-premium con skin restaurada

Por qué: es el caso real del change; sin SkinsRestorer todos los offline se ven como Steve.

1. En tu launcher offline pon EXACTO el nick whitelisteado.
2. Entra a survival: el server te acepta y te lleva a AuthMe (no te rebota por autenticación Mojang).
3. Haz `/register <password> <password>` (primer ingreso) o `/login <password>` (reingresos).
4. Pide a un Java que te mire y mira tú a él: confirma que ambos ven la skin Mojang del nick en vez de Steve.
5. Si el nick no tiene cuenta premium asociada: pide a un operador `/skin set <nick-premium>` y confirma que persiste entre reinicios.

## How-to 3 — Bedrock mutuo por Geyser

Por qué: Geyser/Floodgate traduce skins distinto y los UUIDs Bedrock (`*`) son otro mundo; el cambio de UUIDs offline es lo que más lo rompe.

1. Entra con la cuenta Bedrock a survival (puerto Bedrock del `tunnel:status`).
2. Ponla frente a B (no-premium con skin restaurada).
3. Confirma en Bedrock: ve la skin Java restaurada, no Steve.
4. Confirma en Java: ve la skin del vestidor Bedrock sin intervención de SkinsRestorer.

## How-to 4 — Whitelist como anti-spoofing

Por qué: en offline cualquiera puede decir "soy Chris"; `whitelist=true` + AuthMe es lo único que frena el robo de nick.

1. Intenta entrar con un nick NO whitelisteado (aunque sea el de otro jugador).
2. Confirma: el server te rechaza antes de AuthMe con mensaje de no estar en whitelist.
3. Como operador, confirma en consola: `whitelist list` sigue enforced y `whitelist on` está activo.

## How-to 5 — Solo operador: corte efectivo y backup

Por qué: prueba que el deploy sí pegó en survival y que el pre-wipe es recuperable; mundo + AuthMe DB van juntos (UUIDs offline ≠ premium).

1. En labserv001 confirma el efectivo: `grep -a 'online-mode=false\|SkinsRestorer enabled' logs/latest.log` trae ambas líneas sin stacktrace.
2. Confirma backup pre-wipe: `ls -la plugins/Backuper/Backups/` trae el zip con `world*` + `whitelist.json` + `authme.db`.
3. Si hay que revertir: `mise run stop`, descomprimir el zip en staging y copiar de vuelta según el mapeo de referencia, luego `mise run start` + `sleep:apply`.

## Referencia

- Flujo jugador: nick EXACTO whitelisteado → `/register <p> <p>` (60s, reintenta si patea por tiempo) → `/login <p>` en reingresos. Hasta autenticarse: inmóvil, invulnerable, sin chat/comandos salvo `/login` `/register`.
- Nick ocupado: si el nick ya está online autenticado, la segunda conexión es rechazada y la primera sigue jugando (`ForceSingleSession`, el online no es pateado).
- Comandos operador: `whitelist list|on|reload`, `authme changepassword <nick> <nueva>`, `authme unregister <nick>` (el jugador se vuelve a registrar).
- Log sano: `SkinsRestorer enabled` sin stacktrace, `online-mode=false` efectivo; cero `SUPPORT Minecraft 26` WARNs bloqueantes.
- Restore (RUNBOOK `World backups`): zips horarios en `plugins/Backuper/Backups` (últimos 24, `skipDuplicateBackup`); state files van FLAT:
  - `whitelist.json` → `./whitelist.json`
  - `authme.db` → `plugins/AuthMe/authme.db`
  - `world/` → `./world/` (reemplazo completo)
- Docs jugador: `docs/PLAYER_ACCESS.md` secciones *Primer ingreso* y *No-premium*; operador: `docs/RUNBOOK.md` (*Whitelist without restart*, *Login passwords*, *World backups*).
