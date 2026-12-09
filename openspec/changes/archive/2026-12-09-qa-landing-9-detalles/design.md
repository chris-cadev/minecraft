# Design

## Context

Ver `proposal.md` (Why) y las specs del change (`specs/www-ayuda`, `specs/www-site`, `specs/www-whitelist`).
Estado actual verificado en código: `Tutorial.astro` concentra Paso 1 (`doble-camino` oficial + no-comprado + bloque Java, líneas 42-115), Paso 2 con form embebido + botón duplicado (119-126), Paso 3 con 3A-3D en grilla 2x2 (133-184) y Paso 4 con 4A/4B en 2 columnas (192-231); el layout vive en `guias.css` (`.doble-camino` 2 col ≥860px, solo reglas `code`, sin regla `kbd`); el label vive en `WhitelistFormCard.astro:43`; `LaunchersLibres.astro` está montado en `index.astro:51`; la marca en `Header.astro:11` con ramificaciones en titles, hero, teasers, plugins y footer.

## Goals / Non-Goals

**Goals:**
- Un solo flujo feliz en el landing y un solo side path (`/ayuda` con 3 anchors) enlazable directo.
- Capturas de Pasos 3 y 4 a máximo ancho sin deformar, manteniendo 390px sin overflow.
- Ningún test existente queda en rojo silencioso: se actualiza el que cuenta los links del cluster de Paso 1.

**Non-Goals:**
- No se tocan SQLite, pings/presencia, donaciones, analytics ni tokens visuales.
- No se reescriben textos fuera de los 9 puntos (el tono tijuana-casual y muletillas ya tienen sus changes).

## Decisions

1. **Una sola `/ayuda.astro` con 3 anchors** (decisión del usuario) en vez de dos rutas. Alternativa descartada: `/launchers` + `/errores` separadas — más nav que mantener para un contenido que hoy cabe en una página. Se reutiliza el componente `LaunchersLibres` moviéndolo de `index.astro` a `ayuda.astro`, conservando su `id="launchers-gratis"` para no romper `#launchers-gratis` ya compartidos; `#java` y `#errores` son ids nuevos en la misma página.
2. **Paso 1 oficial + links chicos a `/ayuda`**. El cluster `.descargas` pasa de 2 botones (Descargar + Ver launchers gratis) a primario oficial + link fantasma a `/ayuda#launchers-gratis`; la nota Java queda como una línea "¿Te pidió Java? → `/ayuda#java`". Alternativa descartada: borrar todo rastro de launchers del landing — dejaría sin salida al no-premium que aterriza ahí. El test `onboarding.test.mjs:70` ("cluster conserva 2 enlaces") se actualiza al nuevo cluster.
3. **Paso 3 lineal 3A-3C + link a errores**. Se elimina el bloque 3D del landing; su contenido (nick exacto, foto en Discord) se muda a `/ayuda#errores` junto al catálogo ya disperso. El Paso 3C termina con link chico para no dejar al atorado sin salida.
4. **Apilado solo en Pasos 3 y 4**. Nueva variante (p. ej. `.doble-camino.apilado` → 1 columna siempre) en vez de cambiar el `.doble-camino` global, para no alterar Paso 0 ni futuros usos a 2 columnas. Imágenes ya usan `width:100%; height:auto`, así que el full-width no deforma.
5. **`<kbd>` con estilo propio**. Nueva regla en `guias.css` (fondo `#0e130e`, borde claro, radius, padding, fuente del sistema) separada de `code`; se sustituye `<strong>T</strong>` en `Tutorial.astro:214` y `RulesFaq.astro:77`. Contraste a verificar contra `--texto` sobre fondo oscuro.
6. **`/trade` en una línea**. `white-space:nowrap` en el `code` del item + recorte del texto a "confirman los dos antes de cambiar" para que quepa en desktop y haga wrap controlado en móvil.
7. **Rebrand por barrido**. Mapa viejo→nuevo aplicado a header, `<title>`/descriptions de `index` y `plugins`, hero, `ServerGrid` ("Nuestros mundos"), teaser, portada de plugins y footer; más copies con "nuestros mundos / nuestra guía" (`Tutorial:10,32`, `ServerGrid:86`). Verificación con grep de residuos "Nuestra guía / Nuestros mundos / sin dinero / no puedes comprar / Extras entre amigos / Cómo te aviso".

## Risks / Trade-offs

- [Riesgo] `onboarding.test.mjs` cuenta enlaces del cluster y webps del repo → Mitigación: actualizar la aserción del cluster y no tocar capturas ni presupuesto.
- [Riesgo] `aviso-contrasena.test.mjs` exige 2 `camino` en Paso 4 → Mitigación: el apilado no elimina caminos, solo cambia columnas; el test sigue en verde.
- [Riesgo] Links externos ya compartidos a `#launchers-gratis` en el landing → Mitigación: se conserva el id y se añade redirección de intención (el landing enlaza a `/ayuda#launchers-gratis`).
- [Riesgo] Floating label "¿Dónde te contacto?" más largo que "¿Cómo te aviso?" → Mitigación: verificar a 390px que no se solapa con el placeholder.
- [Trade-off] Una sola `/ayuda` mezcla públicos (no-premium + errores) → se acepta por costo de mantenimiento; se separa en dos rutas solo si la página crece.

## Migration Plan

- Deploy atómico: landing + `/ayuda` salen juntos (los links cruzados no sirven a medias).
- Rollback: revert del change completo; no hay migración de datos.
- Verificación: `npm run build` en `www/`, grep de residuos de copy viejo, `node test/onboarding.test.mjs` y `node test/aviso-contrasena.test.mjs`, recorrido 1280px + 390px de Pasos 3/4 y de los 3 anchors.

## Open Questions

- Ninguna que cambie specs o tareas: el nombre de ruta `/ayuda` y los ids propuestos son los usados en specs y tasks; si en revisión se prefiere `/extra` u otro slug, es rename mecánico.
