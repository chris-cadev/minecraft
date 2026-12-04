# Elementos sueltos (para editores)

Piezas individuales del brand, listas para tomar y usar en edición de video o miniaturas propias. Si solo necesitas "el logo", es el bloque de aquí.

## Archivos

- `logo-bloque-64x58.png` — bloque de hierba pixel-art original (64×58, fondo transparente). Copia de `www/public/logo.png`, que es la fuente canónica: si el logo cambia allá, re-copiar acá.
- `logo-bloque-512x464.png` — mismo bloque escalado ×8 en vecino más próximo (512×464, transparente). Para usar directo en thumbnails o como watermark (bajar opacidad al 30–40%).
- `colores.txt` — paleta hex + uso de cada color.
- `fuentes.md` — qué tipografía usar y de dónde sale.

## Uso rápido

- Watermark en video: `logo-bloque-512x464.png` al 30–40% de opacidad, esquina inferior derecha.
- Thumbnail propia: fondo `#0e130e`, título en blanco, etiqueta de serie con su color de acento (ver `colores.txt`), logo como watermark.
- No estirar el bloque con otro filtro que no sea vecino más próximo: se pierde el pixel-art.
