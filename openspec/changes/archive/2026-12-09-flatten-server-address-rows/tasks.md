# Tasks

## 1. Lista plana agrupada por mundo

- [x] 1.1 Reemplazar el mecanismo de tabs en `www/src/components/ServerGrid.astro` (inputs `tab-radio`, `role="tablist"`, `.tabs:has(#tab-servidor-N)`) por un bloque por mundo: encabezado `h3` + sus filas de transporte, y verificar con `npm --prefix www run build` más un caso en `www/test/` que afirme que las 4 direcciones aparecen en el HTML sin ejecutar JS
- [x] 1.2 Aplicar la separación sutil con tokens existentes (8px intra-grupo, 24px entre grupos, regla izquierda tenue, sin colores nuevos) y verificar midiendo en el HTML renderizado que ningún `style` nuevo introduce un color fuera de `var(--*)`
- [x] 1.3 Bajar el resumen de actividad (`Trafico`) a la línea del encabezado del mundo, una vez por grupo, y verificar que el markup tenga exactamente un `[data-trafico]` por mundo y ninguno dentro de una fila de dirección
- [x] 1.4 Adaptar el estado vacío (sin mundos) al nuevo bloque y verificar que la portada sin `SERVERS_JSON` sigue en 200 con el copy en español y sin contenedores de tab huérfanos
- [x] 1.5 Agregar un caso responsive a 390px (dirección larga `stallion-schools.tun.ply.gg:19132` sin `overflow-x`, botón Copiar alcanzable ≥44px) en la suite UI de `www/test/` y verificarlo con `node test/…` en preview local

## 2. Badge por dirección, con la regla de sin-host

- [x] 2.1 Renderizar el badge en cada fila de transporte (Java y Bedrock del mismo mundo muestran el mismo estado, medido por backend) y verificar en un fixture de dos transportes que ambos chips coinciden
- [x] 2.2 No pintar badge cuando la entrada no tiene dirección visible ("IP por mensaje privado"), y verificar con un fixture de `SERVERS_JSON` con un mundo sin host que esa fila no contiene `data-badge` ni el texto "Sin respuesta"
- [x] 2.3 Conservar los tres estados existentes del chip (con conteo / sin conteo / sin respuesta) tras el reestructurado y verificarlos contra el mismo helper de presencia ya probado en `test/presencia.test.mjs`

## 3. Una sola sección de conexión

- [x] 3.1 Trasladar el contenido único de `www/src/components/EntradaRapida.astro` (versión anunciada + recordatorio `/register` / `/login`) al final del listado de mundos en `ServerGrid.astro`, con `id="entrada-rapida"` sobre ese bloque, y verificar que la portada contiene esa ancla y esas dos notas una sola vez
- [x] 3.2 Quitar el import y el montaje de `EntradaRapida` en `www/src/pages/index.astro` y borrar el componente, verificando con `grep -rn "EntradaRapida\\|data-copiar-entrada" www/src` que no queda ninguna referencia
- [x] 3.3 Eliminar el handler duplicado `[data-copiar-entrada]` y su comentario obsoleto sobre "no duplicar el bind", y verificar que `Copiar` sigue funcionando en la suite UI (un clic → "¡Copiado!")
- [x] 3.4 Verificar que la página quedó sin duplicación: un caso en `www/test/` que cuente ocurrencias de cada dirección visible en el HTML de `/` y exija exactamente 1 por dirección

## 4. Titular coherente y docs

- [x] 4.1 Derivar el titular del agrupamiento interno de `ServerGrid` (no de `servidores.length`, y no de `presencia.mundos()` — esa función descarta entradas sin host y contradiría la lista) y verificar con un fixture de 3 mundos (2 con ambos transportes + 1 de IP privada) que dice "3 mundos", y que un mundo de transporte único cuenta 1
- [x] 4.2 Actualizar `www/README.md` (sección Servidores: describe tarjetas con pestañas) y `docs/PLAYER_ACCESS.md` si menciona las tabs o la entrada rápida, y verificar que el texto ya no prometa el patrón eliminado
- [x] 4.3 Anotar la coordinación pendiente sobre `add-umami-events-tracking` (evento `server-tab` que desaparece) como nota en `openspec/changes/flatten-server-address-rows/`, sin editar ese change, y verificar que la nota nombra el requisito y el escenario afectados

## 5. Integración y despliegue

- [x] 5.1 `npm --prefix www test` en verde y `npm --prefix www run build` sin errores, con la suite UI de `presencia-ui` adaptada a la nueva estructura (una monta por mundo, cero montajes dentro de filas)
- [x] 5.2 `WWW_TAG=<nuevo> mise run www:build && mise run www:push && mise run www:deploy` y verificar en `https://mc.chrislabs.net/` que las 4 direcciones están visibles sin clic, que cada una aparece una sola vez en el HTML y que el titular dice 2 mundos
- [x] 5.3 Verificar en vivo que el badge del mundo con alguien conectado coincide con un SLP directo dentro del intervalo de sondeo, y que una entrada sin host (si se configura) no pinta badge
- [x] 5.4 Confirmar que no quedó CSS de tabs muerto en `ServerGrid.astro` (`.tabs`, `.tab-radio`, `.tab-panel`, `:has()`) y que no hay `role="tab"`/`aria-selected` en el HTML servido

## Workflow follow-up

- Archivar `reframe-landing-for-players` y `add-presence-traffic-indicator` antes de archivar este change, y aplicar el delta que reemplaza el requisito *Entrada directa para quien ya tiene acceso* de `www-scannability`.
- Revisar con el owner el reemplazo del evento `server-tab` antes de implementar `add-umami-events-tracking`.
- Verificar el resultado archivado con `openspec show www-site --type spec`.
