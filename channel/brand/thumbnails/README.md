# Thumbnails

Sistema de 3 series, mismo layout, acento distinto. Fuente: `www/public/logo.png` + texto.

- `thumb-recopilacion-1280x720.png` — acento verde `#9fd08a`.
- `thumb-gameplay-1280x720.png` — acento cálido `#ffc460`.
- `thumb-tutorial-1280x720.png` — acento azul `#8cc8ff`.
- `ejemplo-recopilacion.png` — copia de la plantilla de recopilación como ejemplo de export válido.
- Todas 1280×720, ~36KB (límite YouTube 2MB). Regla: título de 2–4 palabras, izquierda; logo como watermark pequeño y sutil (128px, 40% opacidad) en la esquina inferior derecha; etiqueta de serie arriba.
- Uso: duplicar la plantilla de la serie, cambiar las 2 líneas de título, exportar a JPG calidad 85–90. Verificar legibilidad al 10% de escala (tamaño de feed móvil).
- Regenerar: `python3 channel/brand/generate.py` (Pillow, NotoSans-Bold; en web Silkscreen/Inter).
