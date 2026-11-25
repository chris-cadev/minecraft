# Tasks

## 1. Pin y deploy AuthMe

- [x] 1.1 Extender `deploy.sh` con `fetch_plugin authme` pineado 6.0.1-Paper y preservar `plugins/AuthMe/*.db` en sync world-safe, verificado con `mise run deploy --dry-run` o diff remoto
- [x] 1.2 Desplegar jars a survival y creative y verificar `plugins/AuthMe/config.yml` generado tras primer arranque en ambas instancias vía `mise run logs` / `creative:logs`

## 2. Configuración fase 1

- [x] 2.1 Aplicar config AuthMe uniforme (BCRYPT, limbo total, `ForceSingleSession: true`, `ProtectInventoryBeforeLogIn: true`, timeout 60-90s, sessions OFF, tempban por nombre) y verificar con `/authme reload` + reingreso que pide `/login`
- [ ] 2.2 Ajustar `allowedNicknameCharacters` para prefijo `.` Floodgate si el spike Bedrock lo exige, verificado con join Bedrock real

## 3. Verificación integración

- [ ] 3.1 Spike Java premium + Java no-premium: registro, login, bloqueo en limbo, "already online" con segunda conexión, verificado en survival
- [ ] 3.2 Spike Bedrock vía Geyser/Floodgate con el mismo flujo password, verificado en survival y creative
- [x] 3.3 Verificar whitelist sigue ON como primer filtro y `whitelist:list` sin cambios en ambas instancias

## 4. Docs y runbook

- [x] 4.1 Documentar recuperación (`/authme changepassword`, `/unregister` por consola/RCON) y primer `/register` para jugadores, verificado leyendo el runbook y ejecutando un reset en test
- [x] 4.2 Anotar fase 2 IP real (PROXY v2 Java, NetherNet en None) como limitación conocida no prioritaria en `docs/`, verificado con `git diff` del doc
- [x] 4.3 Paso de password en el tutorial www (`Tutorial.astro` paso 4 + FAQ) y verificado con `npm run build` en `www/`
