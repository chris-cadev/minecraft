# Archivos públicos servidos tal cual (favicons, capturas del tutorial).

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
