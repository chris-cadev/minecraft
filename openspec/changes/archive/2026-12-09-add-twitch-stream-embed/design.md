# Design

## Context

See `proposal.md` for motivation. Current state:
- Astro SSR (`@astrojs/node`, standalone) with per-request env parsing (`SERVERS_JSON` in `src/lib/servidores.ts`); `PUBLIC_ONLY=1` gates `/admin*` on the public service.
- Landing composes `Header/Hero/ServerGrid/Discord/Tutorial/RulesFaq/WhitelistForm/Footer`; styles per component from `tokens.css` + `global.css`.
- Twitch offers no server key requirement for embeds: `https://player.twitch.tv/?channel=<c>&parent=<host>` and `https://www.twitch.tv/embed/<c>/chat?parent=<host>` (parent is mandatory, must match the serving host or the iframe refuses to load).

## Goals / Non-Goals

**Goals:**
- Embed funcional detrás del dominio Cloudflare y en dev local, sin backend nuevo.
- Canal solo por entorno; nada de Twitch quemado en el código.

**Non-Goals:**
- Badge "en vivo ahora" vía Twitch API (requiere client-id/token; el player ya muestra offline solo) — diferible.
- Moderación y overlay OBS — van en `add-stream-chat-moderation`.

## Decisions

1. **Iframes oficiales de Twitch, sin librería de player.**
   Rationale: cero dependencias, el player y el chat los mantiene Twitch (incluido login/moderación nativa del chat). Alternative: `twitch-js`/reproductor propio — rechazado, reinventa auth y playback.
2. **`TWITCH_CHANNEL` leído por request en runtime, como `SERVERS_JSON`.**
   Rationale: cambiar de canal no requiere rebuild (consistente con la lista de servidores). Vacío → sección oculta + `/directo` con mensaje offline. Alternative: `PUBLIC_*` en build — rechazado, obligaría a rebuild por cambio de canal.
3. **`parent` derivado del host del request.**
   Rationale: el embed exige `parent` exacto; el host varía (dominio Cloudflare, `localhost:4321`, `127.0.0.1:4321`). SSR lo calcula por request. Alternative: env `PUBLIC_HOST` — rechazado, un valor fijo rompe dev o prod según cuál se elija.
4. **Slug `/directo`, sección del landing enlazando ahí.**
   Rationale: UI en español; el botón vive cerca de `#empezar`/héroe o como sección propia según paridad visual. Alternative: `/stream` — inglés, inconsistente con el resto del sitio.
5. **Offline = player nativo + tarjeta en español, sin fechas.**
   Rationale: el iframe ya pinta "offline"; la tarjeta del sitio solo añade tono y link a seguir el canal. Sin llamar a la API de Twitch no hay "live" fiable y no se promete.

## Risks / Trade-offs

- [Risk] Adblockers/privacy-badger bloquean iframes de Twitch → Mitigation: fallback con link directo siempre visible (requisito no-JS lo cubre en espíritu; el link se muestra también si el iframe falla).
- [Risk] `parent` incorrecto tras proxy (host header distinto) → Mitigation: derivar de `Astro.url.hostname` del request entrante; verificar en labserv001 tras el dominio final.
- [Risk] `checkOrigin: false` actual no afecta iframes salientes → Ninguna acción (solo aplica a form POST entrantes).

## Migration Plan

Fresh surface, no migration. Rollout: set `TWITCH_CHANNEL` en el compose de labserv001 (o dejar vacío hasta el estreno) y redeploy. Rollback: vaciar `TWITCH_CHANNEL` (la sección desaparece, `/directo` muestra offline).

## Open Questions

- None blocking. Deferrable: posición exacta de la sección en el landing (héroe vs sección propia) — se decide en implementación contra la paridad visual.
