# Tasks

## 1. Inventario de estado en vivo

- [x] 1.1 Inspeccionar `plugins/` en labserv001 (survival + creative) y anotar rutas reales de estado (AuthMe db, LuckPerms, BlockProt, waypoints, `whitelist.json`), verificando con `ls` remoto que cada ruta existe.
- [x] 1.2 Fijar la lista `addDirectoryToBackup` / exclusiones y verificar que cubre el requisito de solo-estado sin incluir `*.jar`, `logs/` ni `plugins/Backuper/Backups`.

## 2. Cableado de deploy

- [x] 2.1 Anadir `BACKUPER_VERSION` a `.env.example` y fetch core de `backuper` en `deploy.sh` (fuera de `GAMEPLAY_PLUGIN_PAIRS`), verificando con `mise run deploy --fetch-only` que resuelve un build Paper para `MC_VERSION=26.3`.
- [x] 2.2 Sincronizar jar a ambas instancias con `deploy` y `creative:deploy`, verificando que `server/plugins/backuper.jar` + `.version` existen localmente y que el rsync no excluye el nuevo jar en modo creative.

## 3. Configuracion de Backuper

- [x] 3.1 Crear `server/plugins/Backuper/config.yml` versionado con `autoBackupPeriod: 60`, `skipDuplicateBackup: true`, `maxBackupsNumber: 24`, zip local, y la lista de estado de 1.2, verificando que el YAML parsea y que las claves existen en la version pineada.
- [x] 3.2 Desplegar config a survival y creative y recargar (`restart` o `backuper reload`), verificando en logs que Backuper habilita sin errores en ambas consolas.

## 4. Verificacion funcional

- [x] 4.1 Forzar un backup manual por instancia y verificar que el zip aparece en `plugins/Backuper/Backups` con `world`, `world_nether`, `world_the_end` + estado dentro.
- [x] 4.2 Verificar skip-sin-cambios dejando el servidor quieto hasta el siguiente ciclo y confirmando que no se crea un zip nuevo ni se evicta historial.
- [x] 4.3 Documentar restauracion manual (stop, unzip, start) en `docs/RUNBOOK.md` y verificar que los comandos documentados corresponden a las rutas reales de ambas instancias.
