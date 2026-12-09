# Proposal

## Why

La sección `Donar` hoy es un muro de texto antes del botón: ~120 palabras entre el kicker y el CTA, con "voluntario, sin ventajas" repetido tres veces, la transferencia dos, un formulario de tres campos con textos de ayuda largos y párrafos de confianza al final. Contra los principios HCI que ya guían el sitio (escaneo rápido, un camino feliz, menos unidades de decisión), la cooperacha debe comunicar en ~10 segundos qué se hace con el dinero y dejar donar de inmediato. Además la meta mensual sube de $150 a $200, y la narrativa de transparencia (luz + internet + sándwich del admin) le da sustento: $103 medidos de luz + internet + comisión + el tiempo del admin cierran en $200 (4 apoyos de $50), mientras $150 vs $103 se sentía inflado.

## What Changes

- `Donar.astro` se comprime a cuatro unidades: encabezado con kicker + mes, barra de progreso con estado, formulario de un campo visible + botón, y una fila compacta de donadores. El botón queda dentro del primer pliegue de lectura sin pasar por párrafos.
- Un solo bloque de transparencia reemplaza a la descripción larga, la lista de 3 bullets de confianza y el párrafo final: dice en 2 frases que la coopera paga la luz y el internet del admin que mantiene el SMP y el CMP prendidos 24/7, y admite sin rodeos que también le cae el sándwich. Tono directo, sin pedir limosna.
- El formulario pasa a camino feliz de un campo: solo nick visible; mensaje en la barra y visibilidad del monto se mueven a un `<details>` "Cómo sales en la barra (opcional)". Sin JavaScript sigue funcionando (native `details` + POST igual que hoy).
- La lista de donadores se comprime a una fila de caritas con monto al lado (prueba social sin mensajes ni fechas en la portada). Asume la opción recomendada en la exploración; el mensaje del donador sigue mostrándose en la tarjeta del admin y el campo sigue existiendo en el intento. **BREAKING** visible: ya no se listan mensajes ni fechas en la sección pública.
- Meta mensual sube a $200: default en `lib/donaciones.ts` (150→200), `.env.example`, `README.md`, comentario de `Donar.astro` (`200 = 4 apoyos de $50`) y docs (`BARRA_DONACIONES.md`, `COSTOS_DONACIONES.md`). El cálculo de apoyos ya deriva de `meta / TICKET`, así que la UI pasa a "4 apoyos" sola.
- Se eliminan las repeticiones: "voluntario, sin ventajas" aparece una sola vez; la transferencia solo en el botón secundario existente; términos enlazados en la misma línea de confianza.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `donations` (delta del change completo pero aún sin archivar `add-donations-intent-webhook`; el código ya está implementado así):
  - `Barra mensual pública con opt-in`: la meta default pasa a $200, el listado público pasa a fila compacta de cara + monto sin mensajes ni fechas visibles, y los estados de la barra se reexpresan en el nuevo microcopy.
  - `Intento por donador con redirect a Stripe`: el formulario público muestra solo nick como campo visible; mensaje y visibilidad siguen enviándose (default) o desde el `<details>` opcional, sin JavaScript.
  - Nuevo requisito `Donar section stays scannable`: techo de bloques de texto antes del botón, una sola mención de lo voluntario, y el bloque de transparencia debe decir destinos del dinero (luz, internet, admin) en lenguaje directo.

> Nota de orden: `add-donations-intent-webhook` (completo) y `add-stripe-donate-button` todavía no están archivados, así que `openspec/specs/donations/` no existe aún y `openspec validate` avisa que este delta MODIFIED no podría archivarse. Hay que archivar primero `add-donations-intent-webhook` (creará el spec base con estos mismos textos) y después este change. Este delta toma como base los requisitos de aquel, que son el estado actual del código. Su escenario menciona `$150 (0 de 3 apoyos)` como ejemplo: se reescribe con $200.

## Impact

- `www/src/components/Donar.astro`: nueva estructura (encabezado, barra, form de 1 campo + `<details>`, fila de donadores, líneas de confianza fusionadas) y copy de transparencia.
- `www/src/lib/donaciones.ts`: default `meta` 150→200 (línea 36).
- `www/.env.example`, `www/README.md`, `www/docker-compose.labserv001.yml` (comentarios): meta documentada en 200. El env `DONACIONES_META` sigue pudiendo sobrescribir; en labserv001 conviene fijar 200 explícito.
- `docs/BARRA_DONACIONES.md` y `docs/COSTOS_DONACIONES.md`: textos de meta y apoyos actualizados.
- Tests: `www/test/donaciones.test.mjs` (default de meta), y asserts de copy en `remove-ai-muletillas`/wording que toquen `Donar.astro`; `add-umami-events-tracking` etiqueta `donar-*`: se verifica que los nombres de eventos sobreviven a la compresión (fuera de alcance re-etiquetar).
- Sin cambios de API, de tabla `donations`, del webhook, ni del admin (más allá de leer la meta nueva).
