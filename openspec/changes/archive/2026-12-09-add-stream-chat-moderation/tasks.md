# Tasks

## 1. Ingesta y store del chat

- [x] 1.1 Crear la tabla `chat_messages` (`sender, text, status, created_at`, índice por fecha) en `src/lib/db.ts` con test de round-trip (insert + cambio de estado), y verificar que el test pasa y la migración es `IF NOT EXISTS`.
- [x] 1.2 Implementar la ingesta del chat de Twitch en servidor (WebSocket IRC anónimo para `TWITCH_CHANNEL`, reconexión con backoff, sin ingesta sin canal) y verificar con un chat de prueba que los mensajes llegan a SQLite en segundos como `pending` y que sin canal no se abre ninguna conexión.

## 2. Moderación en admin + feed público

- [x] 2.1 Crear `src/pages/admin/chat.astro` (lista reciente + aprobar/destacar/ocultar vía POST, tras el Basic Auth existente) y verificar: curar cambia el estado, ocultar excluye del feed, sin credenciales 401 en admin y 404 en el servicio público.
- [x] 2.2 Exponer el feed público de destacados (solo `approved|featured`, escapados, estado vacío en español) para la página del directo, y verificar que nunca filtra `pending|hidden`.
- [x] 2.3 Documentar tabla, estados y flujo de curación en `www/README.md` y verificar que lo documentado coincide con la implementación.

## 3. Overlay para OBS

- [x] 3.1 Crear `/overlay/chat` con token (`OVERLAY_TOKEN`; 404 sin token, con token erróneo o con var vacía) que renderiza destacados con los tokens del sitio sobre fondo transparente y se actualiza por polling sin recarga, y verificar cada escenario de token más la revisión visual.
- [x] 3.2 Añadir `OVERLAY_TOKEN` a `.env.example` y documentar la URL de browser source + rotación del token en `www/README.md`, y verificar que la URL documentada funciona en un navegador limpio tal cual está escrita.
