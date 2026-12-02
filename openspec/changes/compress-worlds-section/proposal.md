# Proposal

## Why

La sección de mundos (`ServerGrid`) hoy es un muro de texto: descripción larga de la sección, aviso de versión de dos líneas, descripción por mundo, filas con chip de dirección + botón "Copiar" de texto + etiqueta de estado verbosa, y una nota de conexión al final. El boceto aprobado del grupo pide lo contrario: un vistazo por mundo — la gráfica de actividad con los números grandes a la derecha (jugadores adentro / capacidad), filas Java/Bedrock comprimidas con botón de copiar de solo icono, y microcopy mínimo.

## What Changes

- Cada mundo muestra su gráfica de actividad (el widget `Trafico`) como panel dominante, con dos números grandes a la derecha: adentro (arriba) y capacidad (abajo), refrescados por el mismo bucle de presencia.
- Las filas de transporte (Java/Bedrock) se comprimen: etiqueta de edición + dirección + botón de copiar de solo icono (SVG copy → check al copiar, con nombre accesible). Sin etiqueta de estado en texto largo; el estado por transporte queda reducido a un punto de color con etiqueta para lectores de pantalla.
- Los párrafos largos se resumen a microcopy mínimo de una línea: descripción de la sección, aviso de versión, nota de conexión (incluye la cláusula de privacidad de contraseñas que exige `avisos.ts`).
- La descripción por mundo (campo `description` de `SERVERS_JSON`) deja de mostrarse en el listado: la gráfica la reemplaza como resumen visual del mundo (el dato sigue existiendo para admin y otros usos). **BREAKING** solo para el contenido visible de la portada, no para datos ni API.
- El botón de copiar de icono reemplaza al botón "Copiar" de texto también en las filas del listado; el feedback "¡Copiado!" pasa a ser visual (icono) + announcement accesible, no un cambio de texto que deforma el layout.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `www-site`: los requisitos del listado de mundos cambian de comportamiento observable:
  - `Server list grouped by world` (añadido por el change aún no archivado `flatten-server-address-rows`) pasa a exigir layout comprimido con gráfica por mundo y botón de copiar de icono.
  - `Status badge per transport address` (ídem) pasa a punto de color + etiqueta accesible en lugar de texto visible.
  - `Activity summary once per world` (ídem) se reescribe: el resumen por mundo es la gráfica con los números adentro/capacidad, no líneas de texto.
  - `Live server status on cards` (en el spec principal) se ajusta a la nueva forma del indicador.
  - Nuevo requisito: `Icon-only copy control` y `Worlds section microcopy stays minimal` (botón de copiar de icono con nombre accesible; techo de longitud por párrafo y qué textos deben seguir presentes).

> Nota de orden: `flatten-server-address-rows` y `add-presence-traffic-indicator` siguen sin archivar; este delta toma como base los requisitos que ellos definen (así está implementado el código hoy). Si `flatten` se modifica antes de aplicar este change, hay que reconciliar los nombres.

## Impact

- `www/src/components/ServerGrid.astro`: maquetación de grupos (panel de gráfica + números), filas de dirección (botón de icono, punto de estado), resumen de párrafos.
- `www/src/components/Trafico.astro`: nueva variante compacta "gráfica" (curva + números adentro/capacidad) sin los párrafos de estado/banda/edad visibles.
- `www/src/lib/presencia-client.ts`: refresca los números de la variante gráfica (`adentro`/`capacidad`) y la etiqueta accesible del punto de estado; handler del botón de copiar deja de reemplazar `textContent` (rompería el SVG).
- Tests: `www/test/mundos.test.mjs` (afirmaciones de filas/Copiar/touch 44px), `www/test/presencia-ui.test.mjs` (chip "En línea · 4/20") y `www/test/presencia-client.test.mjs` pueden necesitar ajuste.
- Wording relacionado: `www/src/pages/support.astro` menciona "botón Copiar"; sigue siendo correcto vía `aria-label`, se verifica y no se toca salvo contradicción.
- Sin cambios de API, de `SERVERS_JSON`, ni del admin.
