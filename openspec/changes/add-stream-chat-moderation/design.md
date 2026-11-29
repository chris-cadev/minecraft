# Design

## Context

See `proposal.md` for motivation. Current state:
- Astro SSR + `better-sqlite3` via `src/lib/db.ts` (tabla `requests`, WAL, `/data/whitelist.db` en volumen `whitelist-data` compartido por `www`/`admin`).
- Admin: `admin/index.astro` tras Basic Auth (`ADMIN_USER`/`ADMIN_PASSWORD_HASH`), acciones vía `POST /api/admin/decide|retry|reopen`; `www` corre con `PUBLIC_ONLY=1` y sus `/admin*` devuelven 404.
- Node 22 con `WebSocket` global estable (sin dependencias para IRC-over-TLS de Twitch: `wss://irc-ws.chat.twitch.tv:443`, login anónimo `justinfan<N>`).

## Goals / Non-Goals

**Goals:**
- Ingesta de solo lectura sin credenciales de Twitch (sin OAuth, sin bot).
- Curación con el mismo patrón del admin existente (Basic Auth + POST + 303).
- Overlay público solo con token, estética del sitio, fondo transparente.

**Non-Goals:**
- Enviar mensajes al chat (el overlay y la página son de lectura).
- Moderación nativa de Twitch (timeouts/bans siguen en Twitch).
- Badges/emotes de terceros (solo texto + nombre de usuario en v1).

## Decisions

1. **Ingesta en el servidor con `WebSocket` global (IRC anónimo), no en el navegador.**
   Rationale: una sola conexión por instancia guarda en SQLite y sirve a página + overlay + admin; evita N conexiones desde clientes y claves en frontend. (Esto es lo "lite con WebSockets": stdlib de Node, sin `tmi.js`.) Alternative: ingesta en el navegador del admin — rechazado, solo captura mientras el admin mira.
2. **Nueva tabla `chat_messages` (`id, sender, text, status pending|approved|featured|hidden, created_at`), índice por `created_at`.**
   Rationale: estados espejo del flujo whitelist (`pending/approved/...`), retención simple por borrado antiguo. Alternative: reutilizar `requests` — rechazado, dominios distintos.
3. **Admin en `/admin/chat` con el mismo gate y patrón POST+303.**
   Rationale: consistencia con `decide/retry`; `PUBLIC_ONLY=1` ya lo oculta en el servicio público. Sin cambios de auth.
4. **Feed de destacados como fragmento/endpoint consumido por `/directo` (change previo).**
   Rationale: desacopla curación de presentación; si el change del embed aún no está aplicado, el feed existe igual. Orden: aplicar embed primero, overlay después.
5. **Overlay en `/overlay/chat?token=...` con polling JSON cada pocos segundos.**
   Rationale: token en query lo acepta OBS como browser source sin headers; polling evita conexiones persistentes (SSE/WS) que OBS a veces duerme. Token erróneo/ausente o `OVERLAY_TOKEN` vacío → 404 sin pistas. Alternative: SSE — rechazado en v1 por robustez en OBS.
6. **Fondo transparente + solo texto escapado.**
   Rationale: el overlay compone sobre el juego; escapar HTML evita inyecciones del chat en el stream.

## Risks / Trade-offs

- [Risk] Twitch limita/cierra IRC anónimo (throttle) → Mitigation: backoff con reintento + log; la página y el overlay degradan a vacío, nunca 500.
- [Risk] Token del overlay filtrado en logs/URL → Mitigation: documentar rotación (`OVERLAY_TOKEN` + restart); el contenido expuesto ya es público (destacados), el token solo evita scraping trivial.
- [Risk] Dos writers SQLite (`www` inserta whitelist, ingesta inserta chat) → Mitigation: WAL ya activo; inserts cortos, sin transacciones largas (mismo patrón que hoy).
- [Risk] Mensajes con PII si un usuario escribe datos personales → Mitigation: solo se publican los curados por un humano; documentar que el store crudo contiene texto de terceros.

## Migration Plan

Tablas nuevas con `CREATE TABLE IF NOT EXISTS` al arrancar (igual que whitelist). Rollout: deploy con `TWITCH_CHANNEL` + `OVERLAY_TOKEN`; verificar ingesta en `/admin/chat` antes del estreno. Rollback: vaciar `TWITCH_CHANNEL` (ingesta parada) y `OVERLAY_TOKEN` (overlay 404); la tabla queda sin usarse.

## Open Questions

- None blocking. Deferrable: intervalo exacto de polling del overlay y límite de mensajes retenidos — se fijan en implementación con valores razonables (p. ej. 3–5 s, últimos 50).
