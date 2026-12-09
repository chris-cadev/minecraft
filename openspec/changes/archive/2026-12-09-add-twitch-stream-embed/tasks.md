# Tasks

## 1. Canal por entorno + embed base

- [x] 1.1 Añadir lectura de `TWITCH_CHANNEL` por request (vacío = sin canal) con `TWITCH_CHANNEL` documentado en `.env.example` y `www/README.md`, y verificar que con la var vacía no se renderiza nada de Twitch y sin la var la página sigue 200.
- [x] 1.2 Crear el componente de embed (`StreamEmbed.astro`: player + chat con `parent` derivado del host del request y link fallback a `twitch.tv/<canal>`) y verificar que los iframes apuntan a `player.twitch.tv` / chat con el `parent` del host actual.

## 2. Landing + página dedicada con paridad visual

- [x] 2.1 Añadir la sección de directo con botón a `/directo` en `index.astro` (oculta sin canal) con los tokens y estilos de botones/tarjetas existentes, y verificar que aparece con canal, desaparece sin canal y navega a `/directo`.
- [x] 2.2 Crear `src/pages/directo.astro` (player + chat lado a lado, apilados en viewport estrecho; mensaje offline en español sin fechas cuando no hay canal; link sin-JS) y verificar cada escenario: con canal, sin canal, sin JS y responsive.
- [x] 2.3 Documentar `TWITCH_CHANNEL` y el comportamiento offline en `www/README.md` y verificar que lo documentado coincide con la implementación (nombre de var y valor por defecto).
- [x] 2.4 Añadir atajo «Directo» en la nav del header (visible desde el hero, condicionado al canal) y verificar que aparece con canal y desaparece sin canal.
