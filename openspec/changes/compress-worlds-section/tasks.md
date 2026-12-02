# Tasks

## 1. Panel de gráfica por mundo (Trafico + refresco)

- [x] 1.1 Añadir `variante="grafica"` a `www/src/components/Trafico.astro`: solo curva SVG (misma geometría), columna de números `data-trafico-adentro`/`data-trafico-capacidad` y resumen `sr-only` `data-trafico-resumen`; sin párrafos visibles de estado/banda/edad/hoy (la banda queda en el `aria-label` del SVG). Verificar con `npm --prefix www run build` y grep al HTML de la portada: dentro del panel no aparecen `.trafico-banda` ni `.trafico-edad`
- [x] 1.2 Extender `descubrirMontos()`/`aplicarMonto()` en `www/src/lib/presencia-client.ts` con los ganchos opcionales `adentro`, `capacidad`, `resumen` y la regla "—" (inalcanzable/sin datos ≠ cero, estados `ok|vacio|stale` con número muestran el conteo). Verificar con `node www/test/presencia-client.test.mjs` añadiendo casos por estado (ok con 4/20 pinta 4 sobre 20; sin-respuesta pinta "—" "—")
- [x] 1.3 Montar en `ServerGrid.astro` el `<Trafico variante="grafica" grupo={g.id}>` dentro de cada bloque de mundo (reemplazando el `compacto` de la cabecera) y verificar con `node www/test/mundos.test.mjs` que hay exactamente un `[data-trafico]` por mundo y ningún número repetido en las filas

## 2. Filas comprimidas: punto de estado y copiar de icono

- [x] 2.1 Cambiar el chip de estado por fila en `ServerGrid.astro` a `<span class="punto-viva" data-badge data-viva>` con el texto de `textoInsignia()` dentro de un hijo `.sr-only`; crear la utilidad `.sr-only` en `www/src/styles/global.css` y el estilo del punto (verde/ámbar por `data-viva`, ≥8px + halo de foco). Verificar que `node www/test/presencia-ui.test.mjs` sigue afirmando `/En línea · 4\/20/` en el HTML (ahora dentro del sr-only)
- [x] 2.2 Adaptar `aplicarInsignias()` en `presencia-client.ts` para escribir en `[data-badge] .sr-only` con fallback a `textContent` cuando no hay hijo (otros montajes). Verificar con un caso nuevo en `node www/test/presencia-client.test.mjs` que cubre ambas formas del DOM
- [x] 2.3 Reemplazar el botón "Copiar" de texto en `ServerGrid.astro` por botón de solo icono (SVG copy/check inline conmutados por `data-copiado`, `aria-label="Copiar dirección de <edición>"`, `min-width/min-height:44px`, `data-copiar` conservado). Reescribir el handler para no tocar `textContent` del botón y anunciar el resultado en un `.sr-only` con `aria-live="polite"`. Verificar en `node www/test/mundos.test.mjs`: tras un clic el botón muestra `data-copiado="ok"` sin cambiar de tamaño (los 4 botones miden ≥44px) y el `aria-label` contiene "Copiar"
- [x] 2.4 Acortar la fila de IP privada a "IP por privado en Discord." y eliminar el render de `grupo-desc` (la `description` del config deja de mostrarse; el campo y `ServidorCfg` no se tocan). Verificar con `node www/test/mundos.test.mjs` (fixture con `description: 'El mundo principal.'` no la contiene; la fila privada no lleva `data-badge` ni afirma "Sin respuesta") y `grep -n "grupo-desc" www/src/components/ServerGrid.astro` sin resultado en el render

## 3. Microcopy mínimo de la sección

- [x] 3.1 Sustituir en `ServerGrid.astro` la `descripcion` de sección, el `version-aviso` y la `nota-conexion` por las cadenas de design.md D5, importando `AVISO_CORTO` desde `lib/avisos.ts` sin reescribirlo. Verificar con `node www/test/aviso-contrasena.test.mjs` (cláusula presente en la portada) y una afirmación nueva en `node www/test/mundos.test.mjs`: cada párrafo visible de la sección, salvo la cláusula, mide ≤240 caracteres y menciona una sola vez whitelist+nick, versión anunciada y `/register`

## 4. Layout, responsive y estado vacío

- [x] 4.1 Ajustar el CSS de `ServerGrid.astro` al bloque del boceto (título, panel curva+números, filas de una línea etiqueta→dirección→punto→icono; gaps 8px intra-mundo, 24px entre mundos; números con `--font-display`, jerarquía por tamaño; sin tokens de color nuevos). Verificar con `grep` que el style añadido solo usa `var(--*)` existentes y con build sin errores
- [x] 4.2 Extender el caso 390px de `node www/test/mundos.test.mjs`: dirección larga `stallion-schools.tun.ply.gg:19132` sin overflow horizontal, botón de icono alcanzable ≥44px y panel de gráfica que se apila por debajo de la fila si no cabe. Verificar `MUNDOS_VACIO=1 UI_SKIP_BUILD=1 node test/mundos.test.mjs` (estado vacío intacto, portada 200)

## 5. Docs y verificación cruzada

- [x] 5.1 Actualizar la sección Servidores de `www/README.md` (describe chips de texto y botones "Copiar" de palabra) al nuevo layout comprimido y verificar que el doc ya no promete los textos eliminados
- [x] 5.2 Correr la suite completa: `npm --prefix www run build && npm --prefix www test && npm --prefix www run test:ui` y verificar todo en verde (incluye el fixture vacío de mundos)

## Workflow follow-up

- Archivar este change SOLO después de `flatten-server-address-rows` (los encabezados MODIFIED del delta apuntan a requisitos que ese change introduce aún sin archivar; `openspec validate` lo advierte hoy)
- Dejar nota (sin editar) en `add-umami-events-tracking` de que el evento `Copiar` del `ServerGrid` se dispara ahora sobre un botón de solo icono: el gancho `data-copiar` se conserva, pero el texto del botón ya no existe como identificador visual
