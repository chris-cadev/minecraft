# Tasks

## 1. Fila con IP y Puerto por campo (`ServerGrid.astro`)

- [x] 1.1 Declarar `host`/`port` en las interfaces de `ServerGrid.astro` (`EntradaServidor` y `Servidor`) y mapearlos en el agrupado por backend, sin tocar el formato de `loadServidores` (`direccion` se conserva para `bonito.astro`), y verificar con `npm run build` en `www/` que compila sin errores de tipos.
- [x] 1.2 Renderizar cada fila como dos chips etiquetados (IP, Puerto) con su botón de copiado por campo en la misma línea: `data-copiar` con el valor crudo del campo (host sin esquema, puerto como número), `aria-label` "Copiar IP|Puerto de <edición>", anuncio `sr-only` por botón, chips con `user-select:all`, puerto siempre visible y `punto-viva` al final con `margin-left:auto`; el handler suma `campo: 'ip'|'puerto'` al evento `server-copiar` (sin valores de red), y verificar con `npm run build` que el HTML de `/` muestra los dos campos por fila.
- [x] 1.3 Actualizar `www/test/mundos.test.mjs` al nuevo contrato visible: host y puerto visibles por separado (el string `host:puerto` ya no aparece), 8 botones `data-copiar=`, copiado probado en cada botón por campo y sin reflow, payload `server-copiar` con `campo` y sin la dirección, 44px y sin scroll horizontal a 390px, y verificar con `node test/mundos.test.mjs` y `MUNDOS_VACIO=1 node test/mundos.test.mjs` en verde.
- [x] 1.4 Documentar la fila en `www/README.md` (fila 18 de la tabla de paridad + bloque "Estado en vivo": dos chips etiquetados, botón por campo, `aria-label` por botón) y verificar con `grep -n "dirección" www/README.md` que el texto describe el markup real de `ServerGrid.astro`.

## 2. Gráfica a todo el ancho del bloque (`trafico.css`)

- [x] 2.1 Quitar el tope de ancho solo a la variante `grafica` (`.trafico-grafica` sin `max-width`; `.trafico` conserva `52ch` para `completa`/`compacto`) y verificar con `node test/mundos.test.mjs` que la gráfica sigue apilándose a 390px sin overflow.
- [x] 2.2 Sumar aserción de ancho en `www/test/mundos.test.mjs`: a ancho desktop el panel de la gráfica mide igual que la fila de dirección del mismo bloque del mundo, y verificar con `node test/mundos.test.mjs` en verde (y roto si se restaura el `max-width`).
- [x] 2.3 Documentar en `www/README.md` (sección "Tráfico de los mundos": el panel llena el ancho del bloque en desktop; la variante `completa` conserva 52ch) y verificar con `grep -n "max-width" www/src/styles/trafico.css` que el texto coincide con el CSS real.

## 3. Copy alineado a la copia por campo

- [x] 3.1 Nota `#entrada-rapida` de `ServerGrid.astro`: "Copia la dirección de tu edición con el icono" → copia la IP y el puerto con los iconos, y verificar con `node test/mundos.test.mjs` que la nota sigue trayendo `/register` y `AVISO_CORTO` (aserciones existentes en verde).
- [x] 3.2 Paso 3 de `Tutorial.astro`: instrucción por edición (Java: pega la IP en Dirección y, si tu fila muestra puerto, agrégalo después de dos puntos; Bedrock: campo Puerto aparte) con verbo literal, y verificar que `grep -rn "host:puerto" www/src --include=*.astro` no devuelve ninguna instrucción al visitante (solo comentarios) y que el copy renderizado en `/` coincide.
- [x] 3.3 `/support` (`support.astro`, las dos menciones de "incluye `host:puerto` tal cual"): describir la copia por campo y el `:puerto` manual en Java, y verificar con `grep -n "tal cual" www/src/pages/support.astro` sin resultados obsoletos y con `npm run build` que la página sigue generándose.
- [x] 3.4 Verificar la coherencia de mecanismo único (spec `www-wording`: "IP pública vs privada explícita") comparando Servidores, Paso 3 y `/support`, y verificar con un `grep` de "por privado" en los tres lugares que los tres dicen lo mismo y ninguno manda a copiar `host:puerto` junto.

## 4. Aceptación integrada

- [x] 4.1 Correr `npm test` y `npm run test:ui` en `www/` (incluye `mundos` en sus dos modos y `presencia-ui`) y verificar ambas suites en verde sin regresiones en los estados del widget de tráfico. (Nota: `test/onboarding.test.mjs` sale con 2 aserciones rotas **ya en master** — 9 rendiciones `.webp` en vez de 7 y 6 atajos en vez de 5; verificado con `git stash`, no es de este change. `npm test`: 21/21; `mundos`: 101/101 y 4/4; `presencia-ui`: 25/25; `fuentes`: 13/13.)
- [x] 4.2 Revisión visual final con `npm run dev`: sección de mundos a 390px y a ancho desktop (gráfica igualando el ancho del bloque, dos chips + dos botones por fila, punto vivo al final, sin overflow), y verificar contra las capturas de la revisión.
