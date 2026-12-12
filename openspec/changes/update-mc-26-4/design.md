# Design

## Context

Ver `proposal.md` para el porqué. Estado actual que da forma al approach:

- Ambas instancias corren `MC_VERSION=26.3` (`common.sh` lo defaultea igual). Paper 26.4 existe desde 2026-12-08 pero solo con builds del canal ALPHA (16 al 12-dic). Histórico a STABLE: 26.1.2 → 22 días, 26.2 → 40, 26.3 → 26.
- `modrinth_resolve` exige que el build declare `MC_VERSION` en `game_versions` y falla en seco si no: de 15 pins, solo `luckperms`, `all-in-one-veinminer` y `bluemap` tienen build 26.4 hoy; los otros 12 no tienen ninguno.
- Sensibilidad real medida en los jars: `worldedit` empaqueta adaptadores compilados por versión hasta `v26_3` (sin `v26_4` no arranca bien), `packetevents` toca protocolo Netty/NMS, `bluemap` parsea formato de chunks, `geyser`/`floodgate` traducen protocolo. BlockProt guarda los locks en NBT sobre los propios bloques (confirmado por su `mysql.yml`: "Protection data always lives in NBT/PDC on the blocks themselves") y lee con NBT-API sensible a versión; en `data/` solo viven audit/usercache y configs.
- Los micro-plugins propios compilan contra `paper-api 26.3.build.273-stable` (`build.sh` de cada uno).
- `www` nombra `ahora 26.3` en 5 archivos + 1 caption, y el periodo `1–2 semanas` en 3. `www/.env` (host-only) lleva `version` por mundo en `SERVERS_JSON`. `/bonito` publica un `.zip` Prism 26.3 en GitHub Release cuyo cliente no conecta a un server 26.4.

## Goals / Non-Goals

**Goals:**
- Migrar survival y creative a 26.4 con gates verificables y rollback probado (Backuper).
- Política de compatibilidad de plugins declarada y reproducible en `deploy` (spec `plugin-curation`).
- Copy del sitio, specs y docs coherentes con 26.4 y el periodo de un mes; pack bonito coincidente con la versión anunciada.

**Non-Goals:**
- Cambios de gameplay, configs de plugins o features nuevas; solo lo que exige la migración.
- Actualizar plugins "por actualizar" más allá de lo que exige 26.4 (salvo los 3 pins que ya traen build).
- Infraestructura de tunnels, whitelist, DB, analytics o stream.
- Rehacer capturas del launcher salvo que su leyenda quede falsa (`Tutorial.astro` ya menciona `1.21.9` de antes; se corrige si estorba, no es requisito del cambio).

## Decisions

1. **Gates de ejecución en vez de fecha fija** ([A] Paper STABLE, [B] plugins sensibles con build 26.4, [C] Geyser/Floodgate verificado). El checklist de pre-deploy vive en `tasks.md`; no se automatiza polling ni cron. Alternativa descartada: fecha fija — ya vimos que el ecosistema manda, no el calendario.
2. **Política de plugins por sensibilidad** (spec `plugin-curation`): build con 26.4 declarado obligatorio en los acoplados a versión/protocolo; "mismo jar" solo por override explícito y nombrado por plugin (una lista en env, p. ej. `PLUGIN_MC_OVERRIDES`), exclusivo para API pura; pin subido donde ya existe build 26.4. Descartado: fallback silencioso a cualquier build anterior (esconde la incompatibilidad justo en los que más duelen) y esperar tags de los 15 (un plugin abandonado bloquearía la migración entera).
3. **`PAPER_BUILD=latest` resuelve el último STABLE** y no-STABLE solo con build numérico pineado (spec `papermc-server`). Descartado: confiar en `latest` tal cual — hoy bajaría el ALPHA #65 sin decirlo.
4. **Los locks no se migran**: BlockProt los guarda en el NBT de los bloques y el upgrade de chunks los lleva puestos. El riesgo es de enforcement, no de datos: si el plugin no lee su NBT, los cofres se ven sin trancar. Mitigación: smoke test sobre un cofre trancado (dueño + amigos intactos) tras el deploy, y backup previo. No hay script de export/import que valga la pena.
5. **Orden del mantenimiento**: aviso en Discord (el copy ya dice "no actualices hasta el aviso") → backup Backuper + confirmar que existe → deploy survival → smoke test (login/`/register`, homes/tpa, locks, `/trade`, grave, mapa web, 1 Bedrock) → deploy creative → deploy de `www` → release bonito + actualizar `BONITO_*`. Rollback = restaurar backup y volver a `MC_VERSION=26.3` con redeploy (el upgrade de mundo es de un solo sentido).
6. **Redacción del periodo: una sola fórmula `un mes`** (`espera un mes`, `tardamos un mes`), en los mismos lugares que nombran versión, sin alternantes `4 semanas` / `30 días` (spec `www-wording`). Es coherente con el gate: 3–6 semanas de Paper + ecosistema.
7. **Pack bonito se reconstruye con el anuncio**: instancia Prism 26.4 con los mods que ya tengan build 26.4 (Sodium/Iris/Distant Horizons/Faithful…), publicada con `bonito-release.sh` como `otro-server-bonito-26.4-v1`. Si algún mod no llega a tiempo, el pack sale sin ese mod y los créditos se ajustan; solo si el pack no arranca se marca el desfase en la página (spec `www-bonito`). Alternativa descartada: dejar el pack 26.3 "hasta que se pueda" sin avisar — no conecta y rompe la promesa de "entra y listo".

## Risks / Trade-offs

- [Paper 26.4 tarda en STABLE más de lo estimado (26.2 tardó 40 días)] → el gate lo absorbe; el sitio ahora promete `un mes` y no se anuncia nada hasta ejecutar.
- [Un plugin sensible nunca publica build 26.4] → el gate bloquea a propósito; escape único: probarlo en staging como "mismo jar" y, si carga y lee bien su NBT/protocolo, moverlo a override documentado. Sustituir el plugin queda fuera de alcance.
- [Plugin habilita pero rompe en runtime (NBT-API, adaptadores, protocolo)] → smoke test del checklist + revisión del log de arranque; Backuper previo como rollback.
- [El override de API-pure envejece mal] → cada override queda nombrado en env con el pin exacto probado; se retira en cuanto el plugin publique build 26.4 (tarea de cierre).
- [Clientes 26.3 no entran al server 26.4] → ventana con aviso previo; el copy del sitio ya anticipa "no actualices hasta el aviso".
- [Restore de Backuper nunca probado] → antes del mantenimiento se valida que el backup reciente existe y restaura sobre una copia (no en producción).

## Migration Plan

1. Gates [A][B][C] en verde (checklist de `tasks.md`).
2. Preparación en repo (sin tocar prod): `MC_VERSION` y pins en `.env`/`.env.example`, default de `common.sh`, `PAPER_VERSION` en ambos `build.sh` + rebuild de micro-plugins, copy de `www` (26.4 + `un mes`), ajustes de tests y docs, `SERVERS_JSON` con `version: 26.4` en el `.env` de prod.
3. Mantenimiento en el orden del apartado 5 (Decisiones), una instancia a la vez.
4. Cierre: anuncio "ya puedes actualizar" en Discord, retiro de overrides que ya no apliquen, `openspec validate` del change.

## Open Questions

- Si WorldEdit (o BlockProt) no publica build 26.4 en semanas: ¿se sustituye el plugin o se espera indefinidamente? El cambio asume espera; sustituir plugins es otro change aparte.
