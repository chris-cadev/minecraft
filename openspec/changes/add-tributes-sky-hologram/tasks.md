# Tasks

## 1. Scaffolding micro `mx-tributes`

- [x] 1.1 Clonar estructura de `mx-event-chest` a `server/plugins-src/mx-tributes/` (plugin.yml, config.yml con R=8, duracion=12s, vol=0.5/pitch=0.7, textos ES) y verificar que compila (`build.sh`) sin DH aun.
- [x] 1.2 Agregar dependencia `provided` DecentHolograms pineada y verificar compilacion contra esa version.

## 2. Logica muerte + filtro + clusters

- [x] 2.1 Implementar listener `PlayerDeathEvent`: filtro mundo (overworld superficie A+B / End siempre / Nether nunca) y verificar con test unitario de la funcion pura `shouldShowHolo(world, y, highestY, skyLight)` (casos: superficie, cueva, Nether, End).
- [x] 2.2 (superseded) Dedup euclidiano por cluster eliminado: el holo ahora es personal por viewer con follow (decision en vivo); sin codigo muerto (`TributeLogic.cluster` removido, test ajustado).
- [x] 2.3 Implementar chat ES Tijuana casual a todos los online (sin Title) con `setDeathMessage(null)` (suprime vanilla) y verificar en vivo con 2 cuentas que solo sale el mensaje propio (6 kills survival: ES ok, sin ingles, sin Title).
- [ ] 2.4 Implementar cola FIFO global (un show activo + pendientes, cap 5 con drop+log) y verificar con 3 muertes seguidas que salen en orden sin solape.
- [x] 2.5 Implementar catalogo de causas `DeathCauses` (DamageCause + asesino -> plantilla ES con <caido>/<asesino>, sin conteo de en pie, fallback generico) y verificar con test que cada causa comun tiene variante y las raras caen al generico.

## 3. Holo + boom por cluster

- [ ] 3.1 Crear holo personal no persistente por viewer (`trib-<id>-<jugador>`, 4 bloques enfrente fijo 12s, head del caido + max 3 lineas, visible solo para el) con auto-borrado + cleanup en disable y verificar que no quedan holos tras timeout ni tras reload.
- [ ] 3.2 Reproducir canon local UNA vez en punto de muerte (sonido de mundo, `MASTER, vol 1.0, pitch 0.5, ENTITY_GENERIC_EXPLODE`, atenuado por distancia: lejos no se oye) + toggle/permiso para ocultar el holo.
- [ ] 3.3 Probar con cuenta Bedrock via Geyser (visibilidad holo a +10Y) y verificar chat llega aunque el holo se pierda en niebla.

## 4. Deploy survival-only

- [x] 4.1 Pinear DecentHolograms en `.env` + `.jar.version` dentro del par `GAMEPLAY_PLUGINS` (no cae en creative) y verificar `mise run deploy` a creative no instala nada de esto en creative.
- [x] 4.2 Documentar fila gameplay en `docs/RUNBOOK.md` (comando status, config, rollback `rm` + restart) y verificar `openspec validate --change add-tributes-sky-hologram` pasa.
- [ ] 4.3 Smoke en survival (muerte overworld superficie + cueva + Nether + End si hay acceso) y verificar logs sin errores y limpieza de holos.
