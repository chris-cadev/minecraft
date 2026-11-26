# Design

## Context

Ver `proposal.md - Why`. Estado actual: PaperMC en `online-mode` default, Geyser+Floodgate con `auth-type: floodgate`, whitelist ON, deploys world-safe vía `deploy.sh`. Sin IP real detrás de playit (todo llega como loopback), por lo que protecciones por IP no son fiables. Dos instancias idénticas: survival y creative.

## Goals / Non-Goals

**Goals:**
- Un solo flujo AuthMe 6.0.1-Paper para Java + Bedrock, sin bridges premium.
- Deploy reproducible: jars pineados como `geyser.jar`/`floodgate.jar`, DB preservada.
- Recuperación operable sin SMTP.

**Non-Goals:**
- Fase 2 IP real Java (PROXY v2 + `paper-global.yml`): documentada, no se implementa. Ver Riesgos.
- Bypass Bedrock/Xbox, 2FA, email recovery, dialogs gráficos: no en fase 1.
- Cambios a `whitelist` / `whitelist-sqlite`: fuera de alcance.

## Decisions

- **AuthMe Reloaded 6.0.1-Paper + SQLite, BCRYPT:** estándar mantenido, build dedicada Paper, soporta MC 26.x. Alternativas descartadas: nLogin (premium de pago, más piezas), forks (AuthMeReReloaded trae Bedrock auto-login pero es no-oficial), JPremium (rompe Floodgate), LibreLogin (pensado para Velocity).
- **Uniforme sin FloodPass en fase 1:** un camino = menos mantenimiento que premium-check + bridge Xbox. Se acepta fricción de teclear. Si el re-tecleo duele, fase 2 añade sesiones, no bypass.
- **Sesiones/tempban IP OFF en fase 1:** sin IP real, `sessions.enabled=true` permitiría heredar sesión con el mismo nick y `tempban` banearía a todos. Se dejan OFF hasta fase 2.
- **Misma config en survival + creative, DBs separadas por instancia:** evita fuga de credenciales entre modos y respeta el aislamiento ya existente. `deploy.sh` extiende `fetch_plugin` a AuthMe y excluye `plugins/AuthMe/*.db` del wipe, igual que `world/`.
- **Timeout 60s + `maxRegPerIp: 0` + captcha ON:** sin IP real detrás de playit (todo llega como loopback), cualquier límite por IP bloquearía a familias enteras; `maxRegPerIp: 0` y `tempban` OFF hasta fase 2. Captcha es por jugador, seguro sin IP real.
- **`allowedNicknameCharacters` con `.`:** Floodgate prefija Bedrock con `.`; patrón `[a-zA-Z0-9_.]*` desde fase 1.
- **Diálogo pre-join OFF, post-join ON:** el diálogo pre-join (fase config de Paper) deja a Bedrock/Geyser atascado en "Locating server" (reportado con AuthMe 6). Geyser sí traduce diálogos post-join a formularios Bedrock; y el chat (`/login` `/register`) funciona en ambas ediciones como fallback.
- **PacketEvents 2.14.0-spigot pineado en `deploy.sh`:** AuthMe lo exige para `ProtectInventoryBeforeLogIn`/`DenyTabComplete`; sin él la spec de inventario no se cumple. Sin config, restart tras deploy.

## Risks / Trade-offs

- [Squat de nick en limbo en loop] → Mitigación: timeout + whitelist ON (solo nicks whitelisteados llegan a AuthMe) + `ForceSingleSession`; el atacante nunca sale de limbo.
- [Sin IP real, AntiBot/tempban débiles] → Mitigación aceptada: documentado como limitación conocida fase 1; fase 2 solo arregla Java.
- [Fase 2 PROXY v2 rompe directo localhost y `nc` local] → Mitigación: cheques por el túnel; `www` pingeando dirección pública sigue OK (lleva header). Por eso fase 2 no es prioritaria.
- [Prefijo `.` Floodgate vs `allowedNicknameCharacters`] → Mitigación: spike con cliente Bedrock real antes de cerrar config; ampliar patrón si hace falta.
- [Olvidos de password] → Mitigación: runbook `/authme changepassword` + `/unregister` por consola/RCON.

## Migration Plan

1. Deploy jars + config AuthMe en survival, restart, spike Java + Bedrock.
2. Repetir en creative.
3. Comunicar a jugadores el primer `/register`.
4. Rollback: quitar jars + restart (whitelist sigue protegiendo).

## Open Questions

- Ninguna que bloquee specs o tasks. Queda deferido: ¿activar dialogs AuthMe 6 (pre-join) cuando todos estén en 1.21.11+?
