# Design

## Context

Ver proposal.md Why. Estado actual: Paper `online-mode` sin gestionar (default `true`, `ONLINE_MODE=off` en `.env` se ignora porque `run.sh`/`common.sh` no lo propagan). Plugins base se resuelven en `deploy.sh` (`geyser`, `floodgate`, `authme`, `packetevents`) y se sincronizan via rsync; gameplay jars se excluyen en creative con `GAMEPLAY_PLUGINS=false`. Geyser template es `server/templates/geyser-config.yml` con auth `floodgate`. SkinsRestorer 15.12.6 verificado con `support Minecraft 26.3` en changelog Hangar. Reset de mundo + AuthMe DB aceptado por el owner.

## Goals / Non-Goals

**Goals:**
- Forzar `online-mode=false` por script en ambas instancias, sin edicion manual en labserv001.
- Entregar `skinsrestorer.jar` como plugin base (no gameplay) con pin versionado igual que AuthMe.
- Mantener orden AuthMe -> skin y compat Floodgate/Geyser sin config extra.

**Non-Goals:**
- Migracion de UUIDs/inventarios (se resetea, no se migra).
- Pandilla de skins custom via URL arbitraria sin moderacion (fase 2 si se pide).
- Proxy Velocity/Waterfall o authlib-injector/Yggdrasil propio.

## Decisions

- **D1: SkinsRestorer Paper (HangarCDN) sobre authlib-injector / mods Fabric.** Rationale: cero mods en cliente, comando unico, standard de comunidad, funciona con Paper puro que ya usamos. Alternativas descartadas: authlib-injector exige cliente modificado; OfflineSkins es solo Fabric.
- **D2: `SKINSRESTORER_VERSION` en `.env` + `fetch_skinsrestorer()` en `deploy.sh` + `SKINSRESTORER_VERSION` en version marker.** Rationale: replica patron AuthMe/PacketEvents (`fetch_authme`), permite `latest` y pin fijo, cachea por `.version`. No usar Modrinth resolve porque SkinsRestorer Paper oficial vive en HangarCDN.
- **D3: `online-mode` como propiedad gestionada en `run.sh:ensure_instance_identity` + `ONLINE_MODE` en `REMOTE_RUN_ENV`.** Rationale: hoy `white-list` y `server-port` ya se fuerzan ahi; mismo patron evita drift manual. Default `off` para ambas instancias, override por env si alguna vez se quiere online.
- **D4: Plugin base, no gameplay.** Rationale: creative excluye gameplay jars; skins debe ir en el sync incondicional junto a `geyser.jar`/`authme.jar`. Si fuera gameplay, creative quedaria sin skins.
- **D5: Orden AuthMe primero, sin Floodgate `username-prefix` tocado.** Rationale: AuthMe limbo ya bloquea movimiento/chat; SkinsRestorer aplica skin al spawn visible sin exponer inventario. No tocar `floodgate/config.yml` preserva UUIDs `*` Bedrock.

## Risks / Trade-offs

- [Risk] Hangar metadata lista `PAPER: 1.8-26.1.1` aunque changelog dice 26.3 -> Mitigacion: spike en creative con `deploy --fetch-only` + arranque y `logs` buscando `SkinsRestorer enabled`; pin fallback a `15.12.5` si falla.
- [Risk] Spoofing en offline (`mismo nick`) -> Mitigacion: whitelist `true` forzado + AuthMe password + sesion unica ya existente en `add-login-auth`.
- [Risk] Cache de skins requiere salida a Mojang desde labserv001 -> Mitigacion: primer login con internet, luego cache local; documentar en runbook.
- [Risk] Reset borra progreso premium -> Mitigacion: anunciar corte, backup `world*` + `whitelist.json` antes, reset AuthMe DB en ambas instancias.
- [Trade-off] `/skin set <url>` abre skins arbitrarias -> Mitigacion fase 1: solo whitelisteados pueden usarlo, permisos por defecto + LuckPerms en fase 2 si abusa.

## Migration Plan

1. Backup remoto `world*`, `whitelist.json`, `plugins/AuthMe/*.db*` en labserv001.
2. `mise creative:deploy && creative:restart` con offline+skins, verificar `/skin` + login no-premium test.
3. Repetir en survival en ventana anunciada, wipe `world*` + AuthMe DB, `mise deploy && restart`.
4. Rollback: quitar jar + `ONLINE_MODE=on` + restaurar backup y `restart`.

## Open Questions

- Ninguna que bloquee specs o tasks. Queda para fase 2: limites LuckPerms para `/skin set` y localizacion ES de mensajes SkinsRestorer via `localize.sh`.
