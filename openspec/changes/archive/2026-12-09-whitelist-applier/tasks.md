# Tasks

## 1. Contrato + preflight

- [x] 1.1 Preflight en labserv001 (python3 vs node, tmux presente, nombres exactos de sesiones survival/creative) y verificar que el mapa instancia→sesión queda escrito en un solo sitio compartido con `whitelist-hot-reload`.
- [x] 1.2 Acordar con `whitelist-hot-reload` la interfaz estable (nombres de tasks, args `<instancia> <jugador> [--bedrock]`, códigos de fallo instancia-caída vs ya-whitelisteado) y verificar que ambos changes la referencian igual.

## 2. Applier en el host

- [x] 2.1 Implementar el applier (endpoint `POST /apply`, bearer timing-safe, allowlist de instancias, validación por edición, `spawn` argv sin shell, timeout acotado, sin secretos en logs) y verificar con tests unitarios los casos token-mal/instancia-desconocida/inyección.
- [x] 2.2 Alojarlo en labserv001 (sesión tmux propia, bind `127.0.0.1`, systemd como alternativa documentada) y verificar smoke test: 401 con mal token, 400 con instancia desconocida, `instance-down` con servidor parado, `applied` en vivo.

## 3. Integración admin

- [x] 3.1 Llamar al applier al aprobar (instancia por `backend`, variante por `edition`, timeout acotado) y verificar que una aprobación crea la petición correcta al applier.
- [x] 3.2 Persistir el outcome por fila (`applied`/`apply-error`/`instance-down` + timestamp, sin revertir el `approved`) con acción de reintentar, y verificar el ciclo fallo → reintento → aplicado.
- [x] 3.3 Verificar que ninguna imagen web contiene llaves SSH, `.env` de deploy ni tunnel secrets (inspección de la imagen + `grep` en el contexto de build).

## 4. Docs + end-to-end

- [x] 4.1 Documentar generación/rotación del token (`openssl rand -hex 32` → `APPLIER_TOKEN` en ambos lados), runbook (instancia caída, reintento, rollback parando el applier) y verificar cada comando documentado.
- [x] 4.2 End-to-end: aprobar en `/admin` → `whitelist list` en la instancia muestra al jugador, sin reinicios; verificar también el caso Bedrock (`fwhitelist`) y que el rollback deja el flujo manual intacto.
- [x] 4.3 Etiquetar el comando manual con la instancia (`[survival] whitelist add Nick`) para que no se confunda al aprobar varios mundos; verificado en la fila de error.
- [x] 4.4 Botón Reabrir en decididas: borra decisión e intento y devuelve la solicitud a pendientes; verificado (approved/error y rejected vuelven a la cola, inexistente da 400).

## 5. Robustez (post-bug: aprobar fallaba)

- [x] 5.1 Endurecer el applier: threading (un request roto no tumba el servidor), `allow_reuse_address` (reinicios sin EADDRINUSE), log a fichero, 500 con JSON ante error interno; verificado con 8 tests unitarios + smoke en labserv001.
- [x] 5.2 Control operable sin quoting frágil: `server/scripts/applier-service.sh {start|stop|restart|status}` en el host + `applier-ctl.sh` en local + tasks `mise run applier:{start|stop|restart|status|smoke}`; verificado el ciclo completo.
- [x] 5.3 Detalle del fallo en la nota de la fila (`token rechazado`, `sin APPLIER_TOKEN`, `applier inalcanzable`, `Backend sin instancia`); verificado cada caso contra stub/applier-caído.
- [x] 5.4 Configurar APPLIER_URL + APPLIER_TOKEN (túnel `mise run applier:tunnel` + `www/.env` en local); verificado approve→applied end-to-end con la config final.

## 6. Transporte RCON (sin tmux ni SSH)

- [x] 6.1 `server/scripts/rcon.map` + `rcon-config.sh`/`rcon-remote.sh`: enable-rcon + puerto + password por instancia, backup de server.properties, store 0600; verificado en survival y creative (sin restart aún).
- [x] 6.2 Reescribir el transporte del applier a cliente RCON stdlib con confirmación del juego (vanilla `Added...`; Bedrock sin marcadores de error); verificado con 10 tests unitarios contra stub RCON real.
- [x] 6.3 Reiniciar Paper (ambas instancias) para activar RCON y verificar end-to-end: approve→`applied` con confirmación real + smoke `mise run applier:smoke` en verde.
- [x] 6.4 Fix `run.sh do_start`: tras un stop graceful la sesión queda con pane muerto y `start`/`restart` decían "already running" sin arrancar; ahora recicla la sesión si no hay java vivo. Verificado ciclo stop→start en creative + RCON live en ambas instancias sin restart adicional.
