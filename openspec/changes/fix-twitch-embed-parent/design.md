# Design

## Context

See proposal.md (Why). Current state: `directo.astro` fija `parent = Astro.url.hostname`; tras el túnel eso es `localhost` y Twitch bloquea (CSP `frame-ancestors localhost`). `astro:env/server` ya gobierna `TWITCH_CHANNEL` (opcional, leído por request); `www/.env` local existe, en labserv001 el env lo pone el compose desde el `.env` del target.

## Goals / Non-Goals

**Goals:**

- Parent determinista en prod sin tocar el comportamiento local.
- Lógica resolutora pura y testeable sin SSR.

**Non-Goals:**

- No tocar túnel/DNS/compose ni el `tunnel run`; no `og:`/canonical; no cambiar el gating por canal.

## Decisions

- **`PUBLIC_HOST` (no `TWITCH_PARENT`, no `SITE_URL`).** Rationale: nombra lo que es — el host público visto por navegadores — y sirve de fuente única si `og:`/canonical lo adoptan después. `TWITCH_PARENT` miente por omisión (es el host del sitio); `SITE_URL` implicaría origen completo y esquema, más del doble de superficie de validación.
- **Fallback a `Astro.url.hostname`, nunca fail-fast.** Rationale: local funciona sin configurar nada (los tests UI locales lo exigen) y un typo en prod degrada al estado actual en vez de tumbar la página. El fix se verifica observando el parent, no rompiendo el deploy.
- **Resolvedor puro en `lib/stream.ts` (`resolveParent(publicHost, requestHost)`).** Rationale: la regla cabe en una función sin SSR y entra al runner unitario existente (`node:test`, patrón de `db.test.mjs`); `directo.astro` queda en una línea.
- **Normalizar a minúsculas + trim; válido = letras/números/guion/punto.** Rationale: Twitch compara el parent exacto; el DNS es case-insensitive y el `.env` lo escribe un humano.

## Risks / Trade-offs

- [Risk] `PUBLIC_HOST` mal escrito en prod (otro host) → embed roto igual → Mitigation: el valor vive en un solo `.env` (target) + README con ejemplo literal; la suite `directo.test.mjs` en modo prod lo detecta (parent != location.hostname).
- [Risk] Confundir `PUBLIC_HOST` con origen/URL completa → Mitigation: schema `server secret optional string`, docs con ejemplo de solo-host, validación que rechaza `://` y rutas.
- [Risk] Caché del edge sirve HTML viejo tras el deploy → Mitigation: verificar con `Page.reload ignoreCache` o esperar TTL; la suite corre contra lo efectivamente servido (es la gracia del modo prod).

## Migration Plan

1. Schema + resolvedor + uso + unit test + docs (repo).
2. `PUBLIC_HOST=mc.chrislabs.net` al `.env` del target en labserv001 (host-only, sin commitear).
3. `www:build/push/deploy` estándar; verificar con `test:ui:prod` que la suite directo pasa a verde.
4. Rollback: vaciar `PUBLIC_HOST` + redeploy = comportamiento anterior exacto.
