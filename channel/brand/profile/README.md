# Profile

Fuente: `www/public/logo.png` (bloque de hierba pixel-art, 64×58) + texto.

- Export: `channel/brand/profile/profile-800.png` — 800×800 PNG, fondo `#121713`, bloque escalado ×7 en vecino más próximo, marco `#1d2a18`, texto "OTRO SERVER" abajo.
- YouTube lo recorta a círculo: lo crítico (bloque) está centrado; el texto queda abajo y se puede cortar en miniatura — el bloque solo ya identifica.
- Legible a 98px: verificar reduciendo al 12% — el bloque sigue reconocible por contraste verde/negro.
- Regenerar: `python3 channel/brand/generate.py` (usa `/usr/share/fonts/noto/NotoSans-Bold.ttf`; en web el equivalente es Silkscreen 700 + Inter).
