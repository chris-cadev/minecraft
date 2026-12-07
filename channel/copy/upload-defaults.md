# Defaults de subida (YouTube Studio → Configuración → Valores predeterminados)

## Idioma y audiencia

- Idioma del video: Español (México)
- Audiencia: **No es contenido para niños** (gameplay con chat en vivo). Solo marcar "sí" si el video es explícitamente infantil, nunca por default.
- Visibilidad de prueba: **Privado** para el primer upload de prueba; luego **No listado** para revisión; **Público** solo al publicar.

## Plantilla de título

`[SERIE] Título en 2–4 palabras | Otro Server`

- Series: `RECOPILACIÓN`, `GAMEPLAY`, `TUTORIAL`.
- Ejemplo: `[RECOPILACIÓN] La caída del puente | Otro Server`

## Plantilla de descripción (sin redes por ahora)

```
<Título del video> — Otro Server de Minecraft 🌵

En este video: <qué pasa en ESTE video, 1–3 líneas>

Serie: <RECOPILACIÓN/GAMEPLAY/TUTORIAL> · Fecha: <YYYY-MM-DD>

#minecraft #otroserver #minecraftespañol
```

La descripción de cada video vive en `videos/exports/<nombre>.meta.toml`,
generada desde `channel/copy/templates/` (base + hijo por serie).
Si un día vuelven las redes, se agregan al template, no al código.

Convención de voz para capítulos: primera persona del presente, verbo de acción
al inicio (`Reviso los cofres`, `Cruzo el lago`, `Las encierro`) — legibles y
certeros sobre la acción del video, sin clickbait. El autogenerado propone;
la voz final se pule en la revisión.

## Tags base

`otro server, minecraft español, servidor minecraft, whitelist, java bedrock`

## Reglas

- No prometer monetización, premios ni fechas que no existan.
- Sin redes en la descripción por ahora (ni web ni Discord/Twitch).
- El archivo final sale de `videos/exports/` con nombre `YYYY-MM-DD_serie_titulo`.
