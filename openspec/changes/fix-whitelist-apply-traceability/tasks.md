# Tasks

## 1. Trazabilidad del apply en el panel www

- [x] 1.1 Idempotencia + logging en `decide/retry/reopen/chat` (leer fila primero, segundo POST idéntico -> 303 sin mutar; una línea `[admin]` por POST con id/outcome/reason sin secretos) y verificar con `npm test` en verde más `curl` doble POST -> 303 sin cambio de estado
- [x] 1.2 Preservar `apply_target` aun en fallo pre-vuelo y pintar `detail` + `ManualCmd` siempre en Decididas, con `retry` que re-resuelve backends contra el mapa vigente, y verificar aprobando con backend desconocido: se ve comando manual y el retry funciona tras corregir config
- [x] 1.3 Pruebas `test/admin-apply-traceability.test.mjs` (doble approve, doble curate chat, error preserva targets, 403 CSRF no muta) y verificar con `npm test` en verde

## 2. Contrato único del comando en los tres caminos

- [x] 2.1 Alinear `www/src/lib/applier.ts` (`buildTargets`: flag bedrock gana, dot inicial fuera, quoting con espacios, `unknownBackends` con detalle) con tabla de contrato comentada y verificar con pruebas unitarias del resolver
- [x] 2.2 Alinear `server/scripts/applier.py` (misma regla Java/Bedrock, confirmación vanilla/Floodgate documentada, log `applier: <state> instance=.. player=..` sin secretos, docstring RCON + `rcon.map`) y verificar con `python3 -m pytest` / `test_applier.py` en verde
- [x] 2.3 Alinear comentarios de `whitelist.sh` / `instances.map` con la tabla (qué hace cada transporte, dónde vive cada mapa) y verificar con `whitelist.sh --dry-run` para un nick Java y un gamertag Bedrock con espacio

## 3. Regla ONLINE_MODE=off simétrica

- [x] 3.1 Portar `fix_offline_uuid + whitelist reload` al camino del applier para Java con `ONLINE_MODE=off`, o devolver `apply-error` explícito que pida el fix manual, y verificar con un add Java en instancia `off`: el jugador queda admitido o el error nombra el fix pendiente

## 4. Verificación integrada

- [x] 4.1 E2E admin: aprobar -> `applied`, parar instancia -> `instance-down`, token RCON malo -> `apply-error` con detalle visible y reintento, y verificar contra entorno local con applier de prueba más `mise run www:build` en verde
- [x] 4.2 Documentar en `www/README.md` la tabla de estados del apply (dónde mirar: columna Nota, log www, log applier) y verificar con `mise exec node@26.13.1 -- openspec validate --change fix-whitelist-apply-traceability --strict` en verde
