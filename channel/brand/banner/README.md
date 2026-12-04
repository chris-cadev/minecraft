# Banner

Fuente: `www/public/logo.png` como watermark + texto centrado. Paleta de la web (`www-site`): fondo `#0e130e`, retícula `#141b14`, panel `#1d2a18`, verde `#9fd08a`, muteado `#b7c4b7`.

- Export: `channel/brand/banner/banner-2560x1440.png` — 2560×1440, ~63KB (límite YouTube 6MB).
- Zona segura 1235×338 centrada (x 662–1897, y 541–879): solo "OTRO SERVER / DE MINECRAFT · JAVA + BEDROCK / Supervivencia · Creativo · Recopilaciones". El bloque central y los watermarks laterales pueden cortarse fuera de ella sin perder info.
- Previews: `preview-tv.jpg` (2560×1440), `preview-desktop.jpg` (recorte 2560×960), `preview-mobile.jpg` (recorte 1235×338). Revisar que ningún recorte corta el nombre.
- Regenerar: `python3 channel/brand/generate.py`. Tipografía raster NotoSans-Bold (en web Silkscreen/Inter); si se cambia el nombre del server, editar el script y re-exportar.
