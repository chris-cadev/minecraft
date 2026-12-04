# Fuentes

- **Web:** Silkscreen (display, 400/700) + Inter (texto). Archivos en `www/public/fonts/` (`silkscreen-*.woff2`, `inter-latin.woff2`).
- **Rasters de este repo** (profile, banner, thumbnails): NotoSans-Bold del sistema (`/usr/share/fonts/noto/NotoSans-Bold.ttf`), porque Pillow no usa woff2 directo. Visualmente cercano al peso bold de Inter.
- **Para editores de video:** si tu editor no tiene Silkscreen, usa una grotesca bold (Inter Bold, Noto Sans Bold o la bold del sistema) para títulos y una regular para textos chicos. Lo importante es mantener jerarquía: título grande blanco + etiqueta de serie con su color de acento.
