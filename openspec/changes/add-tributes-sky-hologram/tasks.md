# Tasks

## 1. Scaffolding micro `mx-tributes`

- [x] 1.1 Clonar estructura de `mx-event-chest` a `server/plugins-src/mx-tributes/` (plugin.yml, config.yml con R=8, duracion=12s, vol=1.0/pitch=0.7, textos ES) y verificar que compila (`build.sh`) sin DH aun.
- [x] 1.2 Agregar dependencia `provided` DecentHolograms pineada y verificar compilacion contra esa version.

## 2. Logica muerte + filtro + clusters

- [x] 2.1 Implementar listener `PlayerDeathEvent`: filtro mundo (overworld superficie A+B / End siempre / Nether nunca) y verificar con test unitario de la funcion pura `shouldShowHolo(world, y, highestY, skyLight)` (casos: superficie, cueva, Nether, End).
- [x] 2.2 Implementar clustering euclidiano R tunable + centroide y verificar con test (2 juntos -> 1 cluster; 3 separados -> 3 clusters).
- [ ] 2.3 Implementar Title + chat ES Tijuana casual a todos los online con `setDeathMessage(null)` (suprime vanilla) y verificar en creative con 2 cuentas que solo sale el mensaje propio.
- [ ] 2.4 Implementar cola FIFO por cluster (un show activo + pendientes, cap 5 con drop+log) y verificar con 3 muertes seguidas que salen en orden sin solape.
- [x] 2.5 Implementar catalogo de causas `DeathCauses` (DamageCause + asesino -> plantilla ES con <caido>/<asesino>/<vivos>, fallback generico) y verificar con test que cada causa comun tiene variante y las raras caen al generico.

## 3. Holo + boom por cluster

- [ ] 3.1 Crear holo temporal no persistente por cluster (`trib-<id>-<idx>`, centroide+10Y, head del caido + max 3 lineas, show solo a miembros) con auto-borrado 12s + cleanup en disable y verificar que no quedan holos tras timeout ni tras reload.
- [ ] 3.2 Reproducir boom per-viewer (`MASTER, vol 1.0, pitch 0.7, ENTITY_GENERIC_EXPLODE`) en posicion del viewer y verificar volumen uniforme en cluster R=8 (se oye igual a 0 y 8 bloques) + toggle/permiso para ocultar.
- [ ] 3.3 Probar con cuenta Bedrock via Geyser (visibilidad holo a +10Y) y verificar Title+chat llegan aunque el holo se pierda en niebla.

## 4. Deploy survival-only

- [x] 4.1 Pinear DecentHolograms en `.env` + `.jar.version` dentro del par `GAMEPLAY_PLUGINS` (no cae en creative) y verificar `mise run deploy` a creative no instala nada de esto en creative.
- [x] 4.2 Documentar fila gameplay en `docs/RUNBOOK.md` (comando status, config, rollback `rm` + restart) y verificar `openspec validate --change add-tributes-sky-hologram` pasa.
- [ ] 4.3 Smoke en survival (muerte overworld superficie + cueva + Nether + End si hay acceso) y verificar logs sin errores y limpieza de holos.
