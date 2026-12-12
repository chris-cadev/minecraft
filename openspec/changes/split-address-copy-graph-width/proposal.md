# Proposal

## Why

En la sección de mundos, cada fila de transporte muestra la dirección como un solo chip `host:puerto` con un solo botón que copia todo junto: quien pega en el campo Puerto de Bedrock (o necesita la IP sola) recibe de más y tiene que editar a mano. Además, la gráfica de actividad del mundo se queda en ~52ch (`max-width` heredado de la variante completa) mientras el bloque del mundo estira hasta el ancho del contenedor, y en desktop se ve como un recorte que no ocupa todo.

## What Changes

- Cada fila Java/Bedrock muestra **IP y Puerto por separado**, en la misma línea de siempre, como dos chips etiquetados con su propio botón de copiado por campo: uno copia solo la IP, otro solo el puerto. Se mantiene la mejora progresiva (sin JS se selecciona a mano), los 44px de objetivo táctil y la confirmación por icono + anuncio accesible.
- El puerto sigue **siempre explícito** en lo visible (regla que ya existe para evitar fallos al copiar), también en filas con puerto por defecto.
- El evento Umami `server-copiar` gana el campo copiado (`ip` o `puerto`) y sigue sin mandar la dirección.
- La gráfica de actividad (variante `grafica`, la única que monta la sección de mundos) **ocupa todo el ancho del bloque del mundo** en desktop; la variante `completa`/`compacto` conserva su tope de 52ch. En móvil nada cambia (ya iba a todo el ancho y se apila a 480px).
- Copy en español que hoy habla del copiado combinado se alinea: nota de conexión directa (`#entrada-rapida`), Paso 3 del Tutorial (Java: IP y, si el mundo no usa el puerto de siempre, `:puerto` en Dirección; Bedrock: campo Puerto aparte) y `/support` ("incluye `host:puerto` tal cual" → copia por campo).
- **BREAKING** para el contenido visible: el string combinado `host:puerto` deja de aparecer en la fila (queda solo como dato `direccion` para otros usos, p. ej. `/bonito`); los tests que asertan su presencia visible se actualizan.

## Capabilities

### New Capabilities

- Ninguna (los dos cambios son comportamiento de capacidades existentes de la portada).

### Modified Capabilities

- `www-site`: la fila de dirección por transporte pasa a IP y Puerto por separado, cada uno copiable con su botón, y la gráfica de actividad llena el ancho del bloque del mundo en desktop.
- `www-analytics-events`: `server-copiar` identifica qué campo se copió (`ip`|`puerto`), sin la dirección.
- `www-tone`: el escenario de verbo literal se dispara al copiar IP o Puerto (antes: `host:puerto`).

## Impact

- Modificados: `www/src/components/ServerGrid.astro` (chips y botones por campo, markup de fila), `www/src/styles/trafico.css` (ancho de la variante `grafica`), `www/src/lib/servidores.ts` (exponer `host`/`port` al grid; `direccion` se conserva), `www/src/components/Tutorial.astro` (Paso 3), `www/src/pages/support.astro`, `www/test/mundos.test.mjs` (conteos y copiado por campo + ancho de la gráfica), `www/README.md` (tabla de paridad y notas de filas/gráfica).
- Sin tocar: sondeo de presencia (`presencia.ts`, `mcstatus.ts`), el mockup de referencia (congelado; el desvío queda documentado en `www/README.md`), `EntradaRapida.astro` (componente huérfano desde `flatten-server-address-rows`, fuera de alcance), variantes `completa`/`compacto` del widget de tráfico.
