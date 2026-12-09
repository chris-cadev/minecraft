# Design

## Context

Ver `proposal.md - Why` para motivación y `specs/donations/spec.md` para requisitos. Estado actual del código:

- `www/src/components/Donar.astro` (128 líneas): sección con kicker, h2, línea `meta`, barra progressbar + `barra-estado`, `lista-donadores` (avatar 40px + nick + monto + mensaje + fecha por fila), `descripcion` larga, form (nick con ayuda, mensaje, checkbox de monto, botón + link transferencia), `lista-confianza` (3 bullets) y párrafo final de ayuda. `TICKET = 50` y `apoyos = ceil(meta/TICKET)`, así que meta 200 produce "4 apoyos" sin tocar lógica.
- `www/src/lib/donaciones.ts:36`: default `meta` 150. El env `DONACIONES_META` lo sobrescribe vía `astro:env` (`astro.config.mjs:90`).
- El form hace POST a `/api/donaciones/intento` (`pages/api/donaciones/intento.ts`) que lee `nick`, `mensaje`, `monto` del body; el endpoint no cambia: campos omitidos deben seguir validando (mensaje vacío = field absent; checkbox desmarcado = field ausente, ya es el patrón HTML de checkboxes).
- `add-umami-events-tracking` (en progreso) planea eventos `donar-*` sobre el botón Stripe y la sección: la compresión no debe borrar los anclajes (`#donar`, el botón, la sección) que ese change etiqueta.
- Restricciones de voz: `tijuana-casual-tone` + `remove-ai-muletillas-www` fijaron punto y seguido (sin `—`), glosario (`nick`, `coopera`/`apoyos`) y copy inline en `.astro`. No i18n.

## Goals / Non-Goals

**Goals:**
- Reducir el camino mensaje→botón a ~10 segundos de escaneo sin perder datos del intento ni accesibilidad sin JS.
- Hacer explícito el destino del dinero (luz, internet, sándwich del admin) en 2 frases.
- Subir la meta default a $200 en código, envs de ejemplo y docs.

**Non-Goals:**
- No tocar el endpoint de intento, el webhook, la tabla `donations`, ni el curaduría del admin.
- No re-etiquetar eventos Umami (solo no romper los anclajes que `add-umami-events-tracking` usará).
- No cambiar `STRIPE_DONATE_URL` ni los tickets del Payment Link ($50/$100/$200 ya cubren el nuevo flow).
- No mover la sección de lugar en `index.astro` ni tocar `Hero`.

## Decisions

1. **Formulario: nick visible + `<details>` opcional.** Los campos `mensaje` y el checkbox `monto` se mueven dentro de un `<details>` etiquetado "Cómo sales en la barra (opcional)". Alternativa descartada: eliminar los campos del form (el webhook y el admin los consumen; perderlos reduciría la prueba social futura y requeriría cambios de API). Alternativa descartada: wizard de 2 pasos (más fricción, JS). `<details>` nativo funciona sin JS y mantiene el POST idéntico.

2. **Fila de donadores compacta.** Una sola fila horizontal (`display:flex`, wrap) de avatares 32-40px con monto al lado del nick en texto pequeño o solo la cara con `title`/`aria-label` cuando no hay permiso de monto; sin mensajes ni fechas. Esto es la opción A de la exploración (asumida, el usuario no respondió; si prefiere conservar mensajitos, es un ajuste de render, no de contrato: el spec fija que mensajes/fechas salen de la portada). Alternativa descartada: carrusel con JS (rompe SSR-only).

3. **Un bloque de transparencia en vez de descripción + bullets + párrafo final.** Copy base (ajustable en impl, respetando el spec): "De tu coopera sale la luz (~$103 medidos) y el internet que mantienen el SMP y el CMP prendidos 24/7. Y el sándwich del admin, no te voy a mentir." La línea de confianza resultante fusiona los 3 bullets en una: "1 minuto, sin cuenta, sin ventajas en juego. Transferencia: datos por privado en Discord. Ver términos." El enlace a términos se conserva (requisito legal del change de legales).

4. **Meta 200 como default, no hardcode.** Se cambia solo el fallback de `loadDonaciones` (150→200) y la documentación; `DONACIONES_META` sigue mandando. En `docker-compose.labserv001.yml` se deja el passthrough y se documenta `DONACIONES_META=200` en el `.env` del servidor (deploy: una línea en el env del host + redeploy). El comentario de `Donar.astro` (`150 = 3 apoyos`) pasa a `200 = 4 apoyos`.

5. **Estados de la barra se reescriben cortos** manteniendo `role="progressbar"` y `aria-label`: vacío "Aún $0 de $200. Sé el primero en echarle $50." / parcial "$X de $200 (Y%). Faltan N apoyos." (los apoyos restantes en vez de pesos faltantes: cuenta más rápida, principio de magnitudes simples) / cubierto igual que hoy.

## Risks / Trade-offs

- [Quitar mensajes de la portada reduce engagement que la banda disfruta] → El campo sigue vivo (admin los ve, spec los conserva como datos); si al usuario no le gusta, revertir es solo el render de la fila (decisión 2 documentada).
- [`<details>` esconde opciones y baja su uso] → Aceptado: la tasa de uso de mensaje/ocultar-monto es marginal vs la fricción de leer 3 campos; el default (monto visible) es el deseado.
- [Faltan N apoyos en lugar de $X puede confundir si alguien dona montos libres] → La barra muestra `$X de $200` al lado; `apoyos = ceil(faltan/TICKET)` se lee igual que la línea meta de hoy.
- [Cambiar el default 150→200 no mueve la meta si el host ya fija `DONACIONES_META=150`] → Tarea de deploy explícita: actualizar `.env` en labserv001 o borrar la variable para heredar el default.
- [Tests de copy actuales assertan textos viejos de Donar] → correr `www/test/donaciones.test.mjs` y greps de muletillas; ajustar asserts, no relajar reglas.

## Migration Plan

1. Deploy normal de `www` (SSR, sin migración de datos).
2. En labserv001: fijar/limpiar `DONACIONES_META=200` en el env del compose y redeploy.
3. Rollback: revertir el commit (el env sigue siendo la fuente si se prefiere 150 temporalmente).

## Open Questions

- Ninguna que bloquee: el monto del botón sigue $50 (TICKET); si más adelante se quieren 3 botones de ticket, es otro change.
