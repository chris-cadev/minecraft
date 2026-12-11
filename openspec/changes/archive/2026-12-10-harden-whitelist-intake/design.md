# Design

## Context

Ver `proposal.md` para el porqué. Estado actual en `www/`: `POST /api/whitelist` valida `NICK_RE` + `contacto.length`, usa `AstroContainer.renderToString(SolicitudPagina)` para el 400 (sin `styles`/`links`, ver `dist/server/pages/api/whitelist.astro.mjs:1091`), y hace `INSERT` en `requests` sin dedupe. `checkOrigin: false` en `astro.config.mjs` por host dinámico. Tras Cloudflare, `clientAddress` no es la IP real. Admin usa Basic Auth sin token CSRF.

## Goals / Non-Goals

- Goals: 400 con CSS vía PRG, un POST válido = una fila, spam barato frenado, admin con CSRF + origen, sin JS funcional, español + foco accesible.
- Non-Goals: captcha/Turnstile, sesiones/cookies, rate limit distribuido con Redis, cambiar el flujo de aprobación manual.

## Decisions

- **PRG también para errores** (`303` a `/?error=nick|contacto|firma|llave#whitelist`, GET renderiza con pipeline normal) sobre `AstroContainer.createFromManifest`. Por qué: reutiliza manifiesto con CSS, elimina URL `/api/whitelist` pegada, evita `renderHead()` vacío y scripts rotos `/app/...`. Alternativa descartada: parchear contenedor con manifiesto (frágil al build).
- **Firma HMAC stateless** (`t + hmac(t, secreto FORM_SECRET)`, 2h, `timingSafeEqual` como en `stripe-webhook.ts`) sobre sesión. Por qué: sin DB ni cookies, encaja con `crypto` ya usado, expira sola. No frena bot que hace GET primero, pero sube costo.
- **Honeypot + 303 falso** sobre bloqueo visible. Por qué: no da feedback al bot, cero fricción humana, `aria-hidden` + fuera de orden de tab.
- **Idempotencia en SQLite** (`form_keys(llave TEXT PRIMARY KEY, creada_en)`, `INSERT` + marcar usada en la misma transacción que `createRequest`) sobre dedupe por `nick+contacto`. Por qué: el dedupe natural bloquea reintentos legítimos (typo) y colisiona entre amigos que comparten contacto.
- **IP real**: `CF-Connecting-IP` → `X-Forwarded-For` (primera) → `clientAddress`, se guarda la resolvida y se muestra truncada como hoy. Rate limit en memoria por IP resolvida (ventana deslizante corta) solo como freno suave, no como bloqueo duro.
- **Admin CSRF**: hidden `__csrf = t + hmac(user+t)` verificado en `middleware.ts` solo para `/api/admin/*` + chequeo `Origin/Referer`, sobre migrar a sesiones. Por qué: sin cambiar auth, mínimo cambio, cubre Basic cacheado.

## Risks / Trade-offs

- [Llave single-use + back button] → el form viejo falla; mitigación: GET siempre emite llave fresca y el error ofrece reintentar con valores preservados.
- [Reloj skew firma 2h] → margen amplio + mensaje "recarga la página".
- [Limpieza `form_keys` crece] → TTL + `DELETE WHERE creada_en < now-48h` por request con límite.
- [`checkOrigin:true` rompe túnel dev] → solo activo cuando `PUBLIC_HOST` es dominio fijo; en dev se mantiene `false`.

## Migration Plan

1. Deploy con `FORM_SECRET` nuevo en labserv001 `.env` (vacío = solo warn en log, firma no exigible hasta rotar).
2. Migración SQLite `form_keys` auto por `getDb()` (como `apply_state`).
3. Smoke: `curl` válido → 303 + 1 fila; doble POST misma llave → 1 fila; inválido → 303 con estilos; `GET /api/whitelist` sigue 404 con CSS.
4. Rollback: revertir imagen anterior; llaves/firmas viejas se ignoran, el form base sigue aceptando sin ellas si `FORM_SECRET` vacío (modo compatible).

## Open Questions

- Ninguno que cambie specs o tareas. Ventana exacta de rate limit (10/min/IP) se ajusta en QA con logs.
