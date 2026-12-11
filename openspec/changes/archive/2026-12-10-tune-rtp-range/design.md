# Design

## Context

Ver proposal.md para motivación. Estado actual: el repo solo pineaba el jar (`SIMPLETP_VERSION=2.0.0-26.1`); el `config.yml` efectivo vive solo en labserv001 (`/home/chris/services/minecraft/plugins/SimpleTP/config.yml` con `world: min 200 / max 5000`). `deploy.sh` sincroniza jars pero excluye `templates/` y nunca toca configs de plugins (evita pisar estado vivo). Worldborder vigente `59999968` (verificado vía consola), cooldown real `300s` (tarea 2.1 de `add-rtp-sign`).

## Goals / Non-Goals

**Goals:**
- Fuente de verdad versionada del rango `1000-500000` para `world`.
- Aplicación idempotente en vivo sin restart (`simpletp reload`).
- Verificación de precondición de borde antes de aplicar.

**Non-Goals:**
- No cambiar motor RTP (sigue SimpleTP), ni cooldown `300s`, ni habilitar nether/end.
- No sincronizar el `config.yml` completo de SimpleTP (tiene comentarios/estado vivo; el deploy de jars sigue intacto).

## Decisions

- **Fragmento versionado `server/simpletp/rtp-range.yml` + script `server/scripts/rtp-range.sh` (por encima de solo documentar el procedimiento):** el fragmento declara `world.min-radius/max-radius` (y centro) y el script lo aplica por SSH de forma idempotente (respaldo con timestamp, parche solo de esas claves, `simpletp reload`, relectura de verificación). Alternativa solo-documental descartada: se vuelve a perder en la próxima edición manual. Alternativa de meter el parche en `deploy.sh` descartada: acopla un cambio de config viva al deploy de jars.
- **Parche quirúrgico de claves, no plantilla completa:** el script edita solo `rtp.worlds.world.{min-radius,max-radius}` y conserva el resto (`avoid-water`, `max-attempts`, cooldown, comentarios). Alternativa de subir un `config.yml` completo descartada por riesgo de clobber.
- **Chequeo de borde como gate:** el script lee el worldborder (consola `worldborder get`) y aborta si el radio útil (`borde/2 - 16`) es menor que `max-radius`. Con `59999968` pasa sin recorte.

## Risks / Trade-offs

- [Generación masiva de chunks a 500k, picos de TPS] → Mitigación: cooldown `300s` vigente; tasks incluyen prueba de 3-5 `/rtp` seguidos con observación de logs/TPS.
- [Parche YAML por texto frágil ante reformatos de SimpleTP] → Mitigación: script usa python3+yaml cuando existe, fallback a edición por claves; verifica relectura y falla si no coincide.
- [Jugadores varados a 500k] → Mitigación: fuera de alcance cambiar `/spawn`/`/back`, pero tasks verifican que siguen operativos.

## Migration Plan

- Deploy: merge del change + correr `mise run rtp-range` (o el script directo) que respalda, parchea, hace `simpletp reload` y verifica. Rollback: restaurar el `.bak.<timestamp>` remoto + `simpletp reload`; el fragmento del repo conserva el valor anterior en git history.

## Open Questions

- Ninguna que cambie specs o tareas. Solo confirmar en ejecución si el host remoto tiene `python3+yaml` (el script lo detecta).
