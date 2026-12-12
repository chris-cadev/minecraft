# Proposal

## Why

Mojang publicó Minecraft 26.4 el 2026-12-08 y ambas instancias siguen en 26.3: quien actualice su launcher no puede entrar hasta que migremos. El sitio promete migrar en `1–2 semanas`, pero el histórico real de Paper (3–6 semanas desde el release de Mojang hasta canal STABLE, más el ecosistema de plugins) no cumple esa promesa: hay que migrar a 26.4 con gates explícitos y ajustar el periodo publicado a un mes.

## What Changes

- `MC_VERSION=26.3` → `26.4` en ambas instancias (survival + creative), ejecutado solo cuando los gates estén en verde: (A) Paper 26.4 en canal STABLE (o BETA con build numérico pineado explícitamente), (B) plugins sensibles con build 26.4, (C) Geyser/Floodgate con soporte 26.4 verificado.
- Política de compatibilidad de plugins por sensibilidad a la versión: build con soporte declarado para 26.4 obligatorio en los sensibles a protocolo/mundo (`worldedit`, `worldguard`, `blockprot-reloaded`, `packetevents`, `bluemap`, geyser/floodgate); "mismo jar" (build taggeado 26.3 usado en 26.4) permitido solo por override explícito y nombrado uno por uno en plugins de API pura; subir pins donde ya existe build 26.4 (`luckperms`, `veinminer`, `bluemap`).
- Micro-plugins propios (`mx-event-chest`, `mx-tributes`): recompilar contra `paper-api` 26.4.
- `www`: textos `ahora 26.3` → `ahora 26.4` (Hero, Tutorial, EntradaRapida, RulesFaq, ayuda) y periodo de migración `Tardamos 1–2 semanas` → `un mes`, en los mismos lugares que nombran versión.
- `/bonito`: re-armar la instancia Prism con mods 26.4 y publicar release nuevo (`otro-server-bonito-26.4-v1`); el pack debe coincidir con la versión estable anunciada, porque un cliente 26.3 no conecta a un server 26.4.
- Docs: `docs/RUNBOOK.md` (tabla de errores, nota de waypoints, pins), `docs/PLAYER_ACCESS.md` (`both servers run 26.4`).
- **BREAKING**: el upgrade de formato de mundo es de un solo sentido en ambas instancias; el rollback es restaurar backup de Backuper (previo al upgrade).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `www-site`: el requisito "Current stable announced as 26.3 with bonito cross-link" pasa a 26.4; el ejemplo de rango `1–2 semanas` de la regla de rayas se ajusta al nuevo periodo.
- `www-wording`: la fórmula única de versión nombra `ahora 26.4`, y se añade el periodo de migración anunciado (un mes) con la misma redacción en todo el sitio.
- `plugin-curation`: la verificación de boot se refuerza con compatibilidad declarada por sensibilidad (build 26.4 obligatorio en sensibles a protocolo/mundo; override explícito y nombrado para API pura).
- `www-bonito`: el `.zip` publicado SHALL coincidir con la versión estable anunciada en la guía.
- `papermc-server`: la resolución del jar Paper SHALL preferir el canal STABLE y SHALL NOT tomar silenciosamente builds de otros canales salvo `PAPER_BUILD` numérico pineado.

## Impact

- `.env` / `.env.example` (`MC_VERSION`, pins Modrinth), default en `server/scripts/common.sh`, `PAPER_VERSION` en `server/plugins-src/mx-event-chest/build.sh` y `server/plugins-src/mx-tributes/build.sh`.
- labserv001: upgrade de mundo en `/home/chris/services/minecraft` y `/home/chris/services/minecraft-creative`, ventana de mantenimiento con aviso previo en Discord, backup de Backuper previo.
- `www/src`: `Hero.astro`, `Tutorial.astro`, `EntradaRapida.astro`, `RulesFaq.astro`, `pages/ayuda.astro` (textos de versión y periodo), `test/mundos.test.mjs`, posibles capturas de `scripts/capturas.mjs`.
- GitHub Release `otro-server-bonito-26.4-v1` + `BONITO_DESCARGA_URL`/`BONITO_SHA256` en `www/.env` (host-only).
- Riesgo principal: si falta build 26.4 de un plugin sensible, el gate bloquea el deploy (a propósito). Si un plugin falla en runtime (p. ej. BlockProt no lee su NBT), los cofres/puertas se ven sin trancar: smoke test sobre un cofre trancado y backup previo son parte del checklist.
