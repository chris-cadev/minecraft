# Design

## Context

Medido en el `ServerGrid.astro` desplegado y en la portada en vivo:

- La sección agrupa por `backend` (`ServerGrid.astro:48-58`) y renderiza una pestaña por grupo con `<input type="radio" name="servidor-tab">` + CSS `:has()` (`:160-165`). Solo un panel está visible; los demás requieren un clic.
- El CSS de las pestañas está **hardcodeado a 6 paneles** (`#tab-servidor-0..5`): con un séptimo mundo el diseño se rompe en silencio. Este change lo elimina de raíz.
- `index.astro:38-41` cuenta `servidores.length` (entradas de transporte) para el titular → "Tenemos 4 mundos" con 2 mundos reales.
- `EntradaRapida.astro` recibe el mismo array y repite las 4 direcciones sin agrupar; nada en el repo enlaza a `#entrada-rapida` (verificado: solo se auto-referencia en su propio `aria-labelledby`).
- `presencia.ts` ya expone `mundos()` (colapso por backend) y `aplicarMuestras()`; `Trafico.astro` ya se parametriza por `grupo`.
- El cambio desplegado `add-presence-traffic-indicator` dejó una regresión latente: el badge se renderiza para *toda* fila, incluyendo las entradas sin host ("IP por mensaje privado"), donde antes no se pintaba nada. Con el `SERVERS_JSON` actual no se ve; con un mundo de IP privada se vería "Sin respuesta" sobre un server que nunca se sondeó.

## Goals / Non-Goals

**Goals:**
- Que un visitante compare los mundos sin hacer clic, y que vea las 4 direcciones en un scroll.
- Que la pertenencia fila→mundo se lea por diseño, no por interacción.
- Que la dirección de cada mundo aparezca una sola vez en la página.
- Cero JS adicional: la estructura ganada no puede depender de script (hoy las tabs tampoco dependen, pero ocultan).

**Non-Goals:**
- No se introduce selector de edición (Java/Bedrock) ni `localStorage`: el owner pidió ver las cuatro direcciones.
- No se cambia `SERVERS_JSON`, el sondeo, la banda típica ni el endpoint.
- No se rediseña el sistema visual (tokens, tipografía, radios) ni las otras secciones.

## Decisions

### D1: lista plana agrupada por proximidad en lugar de tabs
Un `section` con un bloque por mundo: línea de encabezado (nombre del mundo + resumen de actividad) y debajo sus filas de transporte. Agrupación por **proximidad + región común** (Gestalt): 8px entre filas del mismo mundo, 24px entre grupos, y una regla izquierda tenue que muere con el grupo. Alternativas descartadas: *tabs con "mostrar todo"* (sigue ocultando por defecto), *tarjetas por mundo con sub-filas* (más altura y más cajas para 2 mundos), *selector de edición* (rechazado por el owner: quiere las 4 direcciones visibles). Hick y visibilidad del estado del sistema empujan todas a la lista plana: 4 filas visibles baten a "2 visibles + 2 a un clic".

### D2: el separador es sutil y con tokens existentes
Sin nuevo color ni borde grueso: `h3` del mundo en `--font-display` a 15-16px, `--texto-suave`, y separación 3:1 entre grupo e intra-grupo. El `border-radius` y `--borde-claro` de las filas se conservan (paridad visual con el resto del sistema, que sí sigue aplicando). Sin `role="tablist"`/`aria-selected`: la jerarquía de encabezados hace el trabajo para tecnología de apoyo, y eso cumple `Heading hierarchy preserved` mejor que las labels de tab actuales.

### D3: badge por fila de transporte, pero la medición sigue siendo por mundo
El owner quiere un badge junto a cada dirección. Importante para quien lo mantenga: eso es **presentación**, no un sondeo extra. `presencia.ts` sondea una vez por `backend` (si se sondearan las dos filas, cada jugador contaría dos veces). Las dos filas del mismo mundo mostrarán el mismo número, y eso es correcto: el SLP del Java ya incluye a los jugadores de Geyser. Sí pueden diferir en dos casos reales: un mundo declarado solo en Bedrock sobre NetherNet (responde sin conteo) y una entrada sin host (sin badge, ver D5).

### D4: una sola sección de conexión, `#entrada-rapida` como alias
Se borra `EntradaRapida.astro` y su contenido único viaja al final del listado de mundos: una nota compacta con la versión anunciada y el recordatorio `/register` / `/login`, con `id="entrada-rapida"` sobre ese bloque para que un enlace ya compartido en Discord aterrice en el mismo sitio. Se elimina también su handler `[data-copiar-entrada]` (25 líneas duplicadas del de `ServerGrid`): queda un solo mecanismo de copiar, y su comentario actual ("para que el handler global no duplique el bind") queda obsoleto y se borra.

### D5: el badge obedece a lo que se puede afirmar
Regla por fila: con dirección y muestra → `En línea · N/M` (o `En línea` sin conteo); con dirección y sin respuesta → `Sin respuesta · pregunta en Discord`; **sin dirección → ningún badge**, porque no hay nada que sondear y afirmaría silencio sobre un server nunca mirado. Esto cierra la regresión del change desplegado sin tocar la lógica de presencia.

### D6: el titular sale del propio agrupamiento de la lista
El conteo vive en `ServerGrid.astro` (sobre `grupos`, la agrupación por backend que la lista pinta) y `index.astro` deja de pasar un título calculado. **Corrección durante la implementación:** el plan decía usar `presencia.mundos(servidores)`, pero esa función descarta las entradas sin host (son las que no se pueden sondear), así que con un mundo de IP privada el titular diría "2 mundos" mientras la lista muestra 3 — exactamente la contradicción que este change quiere matar. Un mundo con IP privada **es** un mundo para quien lo lee. Con el `SERVERS_JSON` actual: "Tenemos 2 mundos entre amigos", coherente con la descripción de la sección.

## Risks / Tradeoffs

- [Risk] Más altura vertical de la sección → Mitigación: se compensa con borrar la sección duplicada; neto, la página queda **más corta** (8 filas → 4 + una nota).
- [Risk] `add-umami-events-tracking` (sin implementar) especifica el evento `server-tab` sobre las pestañas que desaparecen → Mitigación: tarea de coordinación explícita; no se edita ese change desde este.
- [Risk] `www-scannability` (pendiente de archivar) exige un bloque `Entrada rápida` con direcciones → Mitigación: archivar ese change primero y aplicarle un delta que reemplace el requisito; la intención (ruta directa para el ya whitelisteado) se preserva en un solo lugar.
- [Risk] Un `id` de ancla sin sección visible propia puede confundir a quien audite después → Mitigación: el bloque aliado conserva un `h3`/etiqueta legible y queda documentado aquí.
- [Trade-off] Badges repetidos dentro del mismo mundo (el usuario lo pidió): redundancia aceptada a cambio de que cada dirección tenga su propio estado a la vista.
- [Trade-off] Sin selector de edición, un jugador de Bedrock puede copiar la dirección de Java. Se mitiga con la etiqueta `Java`/`Bedrock` al inicio de cada fila (scent), no con lógica nueva.

## Migration Plan

1. Restructurar `ServerGrid.astro` (agrupación + encabezado + actividad por mundo) y sus tests; la página sigue con las dos secciones.
2. Aplicar la regla de badge por fila (D5) y su caso de prueba; desaparece la regresión.
3. Fusionar el contenido de `EntradaRapida.astro`, borrar el componente y su handler; verificar que no queda huérfano (import, ancla, CSS, test).
4. Corregir el conteo del titular (D6) y docs (`www/README.md`).
5. `npm test` + build + suite UI, deploy con el mismo patrón de tag del change anterior, y verificación en vivo (4 direcciones visibles sin clic, una sola lista, `En línea` coherente con SLP).

Rollback: este change es presentación → `WWW_TAG` anterior en el `.env` del target y `--force-recreate www`. Sin migración de datos, sin variables nuevas.

## Open Questions

- Si se querrá una señal analítica en lugar de `server-tab` (p. ej. `mundo-desplegado` o fiarse del heatmap). Se decide al implementar `add-umami-events-tracking`, no aquí.
