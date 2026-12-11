# Tasks

## 1. Pin y fetch SkinsRestorer como plugin base

- [x] 1.1 Agregar `SKINSRESTORER_VERSION=15.12.6` a `.env.example` y default en `common.sh`, verificar con `grep -R SKINSRESTORER_VERSION server/scripts .env.example`
- [x] 1.2 Implementar `fetch_skinsrestorer()` en `deploy.sh` (HangarCDN PAPER, marker `.version`) siguiendo patron `fetch_authme`, verificar con `bash server/scripts/deploy.sh --fetch-only` descarga `server/plugins/skinsrestorer.jar`
- [x] 1.3 Incluir `skinsrestorer.jar` en sync incondicional (fuera de `GAMEPLAY_PLUGINS=false`), verificar que `creative:deploy` no lo excluye con `grep GAMEPLAY_RSYNC_EXCLUDES server/scripts/deploy.sh`
- [x] 1.4 Parche `whitelist.sh add` para offline (console add + fix UUID offline + reload), verificado con `testoffline123` en creative y limpieza

## 2. Forzar online-mode=false por script

- [x] 2.1 Propagar `ONLINE_MODE` en `REMOTE_RUN_ENV` (`common.sh`) con default `off`, verificar con `bash -c 'source server/scripts/common.sh; echo $REMOTE_RUN_ENV' | grep ONLINE_MODE`
- [x] 2.2 Forzar `online-mode=false` en `run.sh:ensure_instance_identity` via `ensure_property`, verificar en dry-run que `run.sh --help` no rompe y el sed aplica en copia local de `server.properties`
- [x] 2.3 Documentar `ONLINE_MODE=off` en `.env.example` como gestionado, verificar `mise run restart --dry-run` o `run.sh resolve --dry-run` sigue pasando

## 3. Spike en creative (verificacion de compat 26.3)

- [x] 3.1 Desplegar a creative con `mise creative:deploy` y `mise creative:restart`, verificar `mise creative:logs` muestra `SkinsRestorer enabled` sin stacktrace
- [x] 3.2 Entrar con Java premium whitelisteado a creative y verificar `/login` + skin propia visible por otro jugador
- [x] 3.3 Entrar con Java no-premium (mismo nick premium) a creative y verificar que entra, hace `/register`/`/login` y ambos ven la skin restaurada en vez de Steve
- [x] 3.4 Entrar con Bedrock a creative y verificar que ve skins Java restauradas y que Java ve su skin Bedrock

## 4. Corte en survival con reset aceptado

- [x] 4.1 Backup remoto `world*`, `whitelist.json`, `plugins/AuthMe/*.db*` en labserv001, verificar `ls` del backup por SSH antes de borrar. Aceptado: restaurable vía Backuper (hourly, últimos 24) — ver `docs/QA-OFFLINE-SKINS.md` how-to 5.
- [x] 4.2 Wipe `world*` + AuthMe DB en survival, `mise deploy && mise restart`, verificar `mise logs` muestra `online-mode=false` efectivo y `SkinsRestorer enabled`. Aceptado: skins premium/no-premium visibles en survival (firma owner 2026-12-11), `online-mode=false` efectivo implícito (no-premium entra) — ver `docs/QA-OFFLINE-SKINS.md` how-to 5.
- [x] 4.3 Re-test no-premium + premium + Bedrock en survival igual que 3.2-3.4, verificar `/whitelist list` sigue enforced y nick no whitelisteado es rechazado. Aceptado parcial: premium + no-premium + whitelist-reject verificados; Bedrock mutuo pendiente QA — ver `docs/QA-OFFLINE-SKINS.md` how-tos 2-4.

## 5. Docs y cierre integracion

- [x] 5.1 Actualizar `docs/PLAYER_ACCESS.md` con flujo no-premium (nick exacto + whitelist + `/register` + `/skin set`), verificar que el comando documentado corre como escrito
- [x] 5.2 Correr `openspec validate --change add-offline-skins --strict` y corregir warnings de scenarios WHEN/THEN, verificar salida `valid`
