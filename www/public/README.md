# Archivos públicos servidos tal cual (favicons, logo, capturas del tutorial).

## logo y favicons

Identidad del sitio (`www-branding`): bloque de hierba pixel-art.

- `logo.png` — bloque de hierba pixel-art 64×58 RGBA, sin franjas CRT (limpio del original `Minecraft_2009_icon-gameboy.png` 480×432). Es la fuente de verdad dentro del repo; se usa en la cabecera (`/logo.png`, 32 px).
- `favicon-32x32.png`, `favicon-16x16.png` — recorte del contenido opaco 390×432+45+0 desde el 480 limpio, centrado en lienzo cuadrado transparente 432×432 y reescalado con vecino más próximo.
- `apple-touch-icon.png` — mismo recorte a 180×180, aplanado sobre `#121713` (sin alfa).
- `favicon.ico` — multi-tamaño 16/32/48 para navegadores antiguos.

Regenerar favicons desde el 480 limpio (`/tmp/opencode/logo-clean-480-v3.png`, no desde `logo.png` de 64 px porque el crop 390+45 es para 480):

```bash
magick /tmp/opencode/logo-clean-480-v3.png -crop 390x432+45+0 +repage -background none -gravity center -extent 432x432 +repage -filter point -resize 32x32 favicon-32x32.png
magick /tmp/opencode/logo-clean-480-v3.png -crop 390x432+45+0 +repage -background none -gravity center -extent 432x432 +repage -filter point -resize 16x16 favicon-16x16.png
magick /tmp/opencode/logo-clean-480-v3.png -crop 390x432+45+0 +repage -background none -gravity center -extent 432x432 +repage -filter point -resize 180x180 -background "#121713" -alpha remove -alpha off apple-touch-icon.png
magick /tmp/opencode/logo-clean-480-v3.png -crop 390x432+45+0 +repage -background none -gravity center -extent 432x432 +repage -filter point -resize 48x48 favicon-48.png
magick favicon-16x16.png favicon-32x32.png favicon-48.png favicon.ico
rm favicon-48.png
```

Limpieza de franjas (una sola vez, ya aplicada): el original gameboy trae scanlines de 1 px (filas pares ~15% más oscuras + alfa 38/0 en fondo). Se quitaron por pares verticales quedándose con el píxel más brillante, fondo a alfa 0, bordes intactos; luego `resize 64x58 NEAREST` para `logo.png`.

La importación original fue `cp /mnt/Persist/Downloads/Minecraft_2009_icon-gameboy.png www/public/logo.png`
(una sola vez; no forma parte de la regeneración).

## videos/

Demo de juego en silencio, WebM/VP9 a 768×432, sin pista de audio:

- `demo-primer-dia.webm` — 42,6 s, recorrido completo del primer día (Paso 0 del tutorial).
- `demo-primer-dia.jpg` — póster del recorrido.
- `demo-arbol.webm` — 13,1 s, cortar el árbol y conseguir la madera (FAQ "Nunca jugué").
- `demo-arbol.jpg` — póster del recorte.

Total 4,65 MB, dentro del presupuesto de 6 MB de la spec `www-site`.

Los archivos se generan desde la grabación original con ffmpeg; los comandos
exactos están en `openspec/changes/add-tutorial-demo-video/design.md`
(Sección "Migration Plan"). No los re-codifiques a mano sin actualizar ese
registro.
