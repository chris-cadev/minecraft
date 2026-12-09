# Tasks

## 1. Publicar las 3 capturas del Paso 3

- [x] 1.1 Copiar los PNG de root a `www/public/capturas/` como `paso3-menu-multijugador.png` (desde `screenshot-2026-11-25_17-57-24.png`), `paso3-anadir-servidor.png` (desde `…17-58-12.png`) y `paso3-pegar-direccion.png` (desde `…18-00-12.png`), y verificar con `ls -lh www/public/capturas/paso3-*.png` que existen los 3 ficheros
- [x] 1.2 Sanitizar la copia `paso3-pegar-direccion.png` (recortar la notificación "Screenshot saved" y tapar `stallion-hard.tun.ply.gg` con dirección de ejemplo/difuminado) y verificar visualmente que ya no se lee ninguna dirección real ni aparece la notificación
- [x] 1.3 Confirmar que los originales en root quedan intactos (`md5sum screenshot-2026-11-25_17-*.png screenshot-2026-11-25_18-*.png` sin cambios) y que ningún PNG publicado contiene la cadena del túnel

## 2. Tutorial.astro — Paso 3 con fotos reales

- [x] 2.1 Sustituir el placeholder `Foto 3A · Menú` por `<img src="/capturas/paso3-menu-multijugador.png" width="2534" height="1384" loading="lazy">` con `alt` en español y caption "En el menú principal, pulsa **Multijugador**.", y verificar que ya no queda ningún `.captura-marco` con texto `Foto 3A` en el fichero
- [x] 2.2 Sustituir el placeholder `Foto 3B · Añadir` por `<img src="/capturas/paso3-anadir-servidor.png" width="2534" height="1384" loading="lazy">` con `alt` en español y caption del botón Añadir, y verificar que ya no queda `Foto 3B` en el fichero
- [x] 2.3 Sustituir el placeholder `Foto 3C · Dirección` por la imagen sanitizada con `alt` en español y caption de pegar dirección + `Listo`, y verificar que ya no queda `Foto 3C` en el fichero
- [x] 2.4 Confirmar que `Foto 1B`, `1C`, `1D` y `3D` siguen como `.captura-marco` con su leyenda "Aquí irá foto…", verificando con `grep -c "Foto [13][BCD]" www/src/components/Tutorial.astro` que quedan exactamente 4 placeholders

## 3. Documentación y verificación final

- [x] 3.1 Actualizar el comentario de cabecera de `www/scripts/capturas.mjs` (3A/3B/3C pasan a "aporte manual publicado", pendientes solo 1B/1C/1D/3D) y verificar que el script sigue ejecutable sin cambios de lógica (`node --check www/scripts/capturas.mjs`)
- [x] 3.2 Compilar y revisar visualmente el Paso 3 (`bun run build` o `astro check` en `www/` + abrir `/#paso3`), verificando que las 3 fotos cargan con lazy, sin salto de layout, y que 1B/1C/1D/3D siguen punteados
