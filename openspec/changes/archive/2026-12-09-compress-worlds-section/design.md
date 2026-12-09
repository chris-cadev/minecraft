# Design

## Context

Ver `proposal.md - Why` para la motivación y `specs/www-site/spec.md` para los requisitos. Estado actual del terreno:

- `ServerGrid.astro` renderiza por mundo: `h3` + `Trafico compacto` en la cabecera, `p.grupo-desc` (descripción del `SERVERS_JSON`), filas `[etiqueta edición][code dirección][button "Copiar" texto][chip de estado con texto]`, más `version-aviso`, `descripcion` de sección y `nota-conexion` al final.
- `Trafico.astro` es el dueño visual del view-model de presencia: pinta la curva SVG por hora más varias líneas de texto (estado, nivel, banda, edad, hoy). El bucle de refresco (`presencia-client.ts`) descubre cada `[data-trafico]` y repinta por ganchos `data-trafico-estado|nivel|banda|edad|punto|ahora`; los chips de fila se refrescan aparte vía `[data-badge]` con `textoInsignia()`.
- El handler de copiar reemplaza `btn.textContent` para el feedback — incompatible con un botón de solo icono (borraría el SVG).
- No existe una utilidad `.sr-only` global; el skip-link de `global.css` usa su propio patrón empujado fuera de pantalla.
- Orden de deltas: `flatten-server-address-rows` y `add-presence-traffic-indicator` están implementados pero sin archivar. Los requisitos MODIFIED de este delta usan los nombres de `flatten`; **este change solo puede archivarse después de `flatten`** (`openspec validate` ya lo advierte).

## Goals / Non-Goals

**Goals:**

- Panel de gráfica por mundo con los números adentro/capacidad a la derecha, vivo desde el mismo bucle de presencia.
- Filas de transporte de una línea: etiqueta, dirección, punto de estado, botón de copiar de icono.
- Microcopy de sección reducido a una línea por párrafo, conservando cláusula de contraseña, versión, whitelist y `/register`.

**Non-Goals:**

- No cambian `SERVERS_JSON`, la API `/api/presencia`, el admin, ni el rollup de presencia (`presencia.ts`).
- No se añaden imágenes/capturas nuevas de mundos (la "gráfica" es el widget de presencia).
- No se rediseñan otras secciones ni la FAQ (el copy de `support.astro` que menciona "botón Copiar" sigue siendo válido vía `aria-label`).

## Decisions

### D1. Variante `grafica` dentro de `Trafico.astro`, no un componente nuevo

`Trafico` recibe `variante="grafica"` (prop nuevo; los montajes actuales no cambian). La variante pinta solo: curva SVG (misma geometría `barraHora`, mismas constantes), columna de números `<strong data-trafico-adentro>` sobre `<span data-trafico-capacidad>`, y un resumen accesible `<p class="sr-only" data-trafico-resumen>`. Se omiten los párrafos visibles de estado/nivel/banda/edad/hoy; el texto de banda sigue vivo en el `aria-label` del SVG y en el resumen.

**Por qué**: la premisa del componente (`add-presence-traffic-indicator`) es un solo dueño del view-model para que tarjeta y widget no se contradigan; un `WorldGraphPanel.astro` aparte duplicaría geometría y estados y rompería esa garantía. **Alternativa considerada**: componente nuevo — descartada.

### D2. Números de la gráfica: pintado por el mismo bucle, con "—" como estado honesto

`descubrirMontos()` añade los ganchos opcionales `adentro`, `capacidad`, `resumen` (null-safety: los montajes viejos no los tienen). `aplicarMonto()` pinta:
- `adentro` = `modelo.adentro` SOLO si `estado ∈ {ok, vacio, stale}` y es número; si no `—`.
- `capacidad` = `modelo.capacidad` o `—`.
- `resumen` = `"{adentro} de {capacidad} adentro"` (o el texto de estado corto si no hay conteo).

`—` (no `0`) para inalcanzable/sin datos respeta la regla de fondo de `presencia.ts`: un mundo inalcanzable no es un mundo vacío. Render SSR idéntico al pintado inicial para evitar salto visual (mismo helper de server-side que usa `modeloPresencia`).

### D3. Punto de estado por fila reutilizando `textoInsignia()`

El chip `[data-badge]` se reduce a `<span class="punto-viva" data-badge={unidad} data-viva={..}><span class="sr-only">{textoInsignia(...)}</span></span>`. El color sale de `data-viva` (verde) / atributo nuevo `data-muerta` o el propio `data-viva="no"` (ámbar). `aplicarInsignias()` sigue escribiendo `textContent` en el nodo — ahora el texto cae dentro del `.sr-only` hijo… no: `textContent` borrará al hijo. Por eso `aplicarInsignias` cambia a escribir en `[data-badge] .sr-only` (con fallback si no existe, para no romper otros montajes) y deja `data-viva` en el padre. Ventaja: las cadenas de `textoInsignia()` no se duplican y `test/presencia-ui.test.mjs` (`/En línea · 4\/20/`) sigue pasando porque el texto sigue en el HTML.

**Alternativa**: dot puro CSS con tooltip — descartada: el anuncio accesible y la prueba de no-contradicción tarjeta/widget piden el texto real.

### D4. Botón de copiar de icono con feedback sin reflow

`<button class="btn-copiar" data-copiar={dir} aria-label="Copiar dirección de {edicion}">` con dos SVG inline (copy y check) conmutados por `data-copiado="ok|error|"` en el botón; el span `.sr-only data-copiar-msg` con `aria-live="polite"` recibe "¡Copiado!" / "Selecciona el texto manualmente". El handler deja de tocar `textContent`. Se conserva `role` implícito de botón y `:focus-visible` existente.

- Tamaño táctil: `min-width:44px; min-height:44px` aunque no haya texto (el test de mundos lo mide).
- `data-copiar` se conserva como gancho: `add-umami-events-tracking` (en backlog) planea eventos sobre los botones Copiar del `ServerGrid`; no cambiar el atributo mantiene su binding.
- Iconos: SVG inline de 20px, trazo `currentColor`, sin librería nueva (misma política de iconografía del repo — no hay librería de iconos hoy).

### D5. Microcopy exacto (fuente única, en español, tuteo casual)

| Bloque | Hoy | Nuevo (objetivo ≤240 chars) |
| --- | --- | --- |
| `descripcion` sección | 3 frases + regla de Copiar/IP privada | "Mundos con whitelist: pide acceso con tu nick en Discord y la banda te pasa la dirección. Java y Bedrock entran a los mismos mundos." |
| `version-aviso` | 3 frases con "◆" | "◆ Jugamos la última estable anunciada en Discord (ahora 1.21): no actualices hasta el aviso." |
| `grupo-desc` | `description` del config | Se elimina del listado (D6). |
| `nota-conexion` | 4 cláusulas + `AVISO_CORTO` | "¿Ya tienes acceso? Copia la dirección de tu edición y, la primera vez, <code>/register</code> y <code>/login</code>. {AVISO_CORTO}" — la cláusula se importa literal desde `avisos.ts` (no se reescribe). |
| Chip de estado por fila | "En línea · 3/20" / "Sin respuesta · pregunta en Discord" visibles | Punto de color; el texto queda solo para lectores de pantalla (D3). |
| Filas IP privada | "IP por mensaje privado: te la pasamos por Discord." | "IP por privado en Discord." (la explicación completa vive una sola vez en la `descripcion`). |

**Escenario "No duplicated explanation"** se cumple así: la frase corta en la fila + el significado en la intro, nunca al revés.

### D6. La `description` por mundo deja de renderizarse en ServerGrid

El campo sigue existiendo en `SERVERS_JSON`/`ServidorCfg` (admin y futuro uso lo conservan); `GrupoServidor.descripcion` se quita de la vista (o se deja vacío el render). Es la decisión visible del cambio de contenido del proposal; el boceto no tiene sitio para texto por mundo.

### D7. Maquetación del bloque por mundo

```
grupo
├─ h3 (título mundo)
├─ panel-gráfica [ curva (flex:1) | columna números 20 / 1 ]
└─ filas: [etiqueta Java]  dirección……  ·  [icono]
          [etiqueta Bedrock] dirección…… ·  [icono]
```

Gap intra-mundo 8px, entre mundos 24px (se mantiene la separación por proximidad de `flatten`). Panel con fondo `--superficie` y `--radio` existentes; los números usan `--font-display` (Silkscreen) a ~24px/14px, jerarquía por tamaño no por color nuevo. Sin tokens nuevos salvo los ya existentes (`--ambar`, `--verde`).

## Risks / Trade-offs

- [Archivo de deltas en orden: MODIFIED apunta a requisitos de `flatten` sin archivar] → documentado aquí y en el proposal; verificar `openspec status` de `flatten` antes de archivar este change; si `flatten` renombra algo, actualizar los encabezados de este delta (son los únicos puntos de contacto).
- [El cambio de `aplicarInsignias` puede romper otros montajes de `[data-badge]`] → buscar usos de `data-badge` fuera de ServerGrid antes de editar (hoy solo ServerGrid) y mantener el fallback `textContent` cuando no hay hijo `.sr-only`.
- [Perder las líneas de texto de actividad (banda, edad, "hoy X h") resta contexto] → el resumen `sr-only` + `aria-label` del SVG conservan la información para quien la necesite; la banda típica sigue visible en la página dedicada de tráfico (`Trafico` no compacto en otras vistas); si el dato de "cuándo hay gente" se extraña, es un cambio de contenido futuro, no un bug.
- [Botón sin texto "Copiar" puede bajar el uso] → mitigado con `aria-label` explícito y microcopy de la intro ("usa el icono para copiar") si al aplicar se detecta confusión; decisión reversible: el layout lo permite.
- [`test/mundos.test.mjs` y `test/presencia-ui.test.mjs` afirman textos que cambian] → actualizarlos en el propio change (parte de tasks), no dejar tests rojos.

## Migration Plan

Deploy normal de `www` (build Astro + preview + suite `node test/*.test.mjs`). Sin migración de datos: `SERVERS_JSON` no cambia de forma. Rollback = revertir el commit; ningún gancho (`data-copiar`, `data-trafico`, `data-badge`) cambia de nombre.

## Open Questions

- Si la capacidad declarada (`max`) falta en un mundo, ¿se muestra "—" o se oculta el número inferior? Asumimos "—" (columna estable); se puede afinar en impl sin tocar specs.
