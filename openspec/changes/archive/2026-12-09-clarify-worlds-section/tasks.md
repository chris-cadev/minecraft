# Tasks

## 1. Títulos por modo

- [x] 1.1 Confirmar `name`/`backend` de cada entrada del `SERVERS_JSON` de prod (sin exponer secretos) y registrar la resolución de títulos (rename en config o mapa backend→etiqueta), y verificar que la decisión queda escrita en el diseño antes de codificar.
- [x] 1.2 Implementar la cadena de resolución de títulos en `ServerGrid.astro` (nombre modo intacto → mapa backend → título derivado) con fallback garantizado, y verificar que cada grupo renderiza su `h3` como "Mundo supervivencia" / "Mundo creativo" y el titular sigue contando mundos.

## 2. Versión por mundo

- [x] 2.1 Pasar la versión ya parseada (`insignias`) a `GrupoServidor` y renderizar una línea de versión por grupo bajo el `h3`, y verificar que cada mundo muestra su versión y ninguna fila la repite.
- [x] 2.2 Adelgazar `.version-aviso` global a solo la advertencia de no actualizar y verificar que la advertencia aparece exactamente una vez en la sección.

## 3. Gráfica autoevidente

- [x] 3.1 Agregar caption visible corto y unidad "adentro" visible a la variante gráfica de `Trafico.astro` recortando el `sr-only` a la oración de estado, y verificar a 1280px que un lector nuevo entiende qué mide la gráfica y que no hay doble lectura en lector de pantalla.
- [x] 3.2 Actualizar `mundos.test.mjs` (reparto de palabras-clave, tope por línea, caption presente y corto, una versión por grupo, advertencia una vez) y verificar que `node test/mundos.test.mjs` pasa.

## 4. Intro escaneable y verificación final

- [x] 4.1 Partir `.descripcion` en tres líneas de una idea sin tocar `.nota-conexion` (cláusula literal intacta) y verificar que cada palabra-clave aparece exactamente una vez en la sección.
- [x] 4.2 Correr `npm run build` en `www/`, recorrer `#servidores` a 1280px y 390px sin overflow ni errores JS, y verificar que el recuento visual coincide con el titular de mundos.

## 5. Push de imagen y recreate en labserv001

- [x] 5.1 Correr `mise run www:build` y verificar que las 3 imágenes (`mc-www`, `mc-admin`, `mc-applier`) se construyen sin error.
- [x] 5.2 Correr `mise run www:push` y verificar que los digests nuevos quedan en `registry:5000`.
- [x] 5.3 Correr `mise run www:deploy` (sync de compose, env-check, pull + `up -d --force-recreate www www_cloudflare`) y verificar que `www-1` queda Up (healthy).
- [x] 5.4 Recrear `admin` en labserv001 (pull + `up -d --force-recreate admin`, su imagen comparte el código) y verificar que `admin-1` queda Up.
- [x] 5.5 Verificar en `https://mc.chrislabs.net/` que `#servidores` muestra títulos por modo, versión por mundo, caption de la gráfica y cero restos del copy anterior, con landing y `/ayuda` en 200.
