# Proposal

## Why

El embed de Twitch en `/directo` no se despliega en producción: `directo.astro` toma el `parent` de `Astro.url.hostname`, que detrás del túnel Cloudflare resuelve `localhost`. Twitch responde con `frame-ancestors http://localhost:*` y el navegador tumba reproductor y chat (verificado en consola + suite `test/directo.test.mjs`: 3 FAILs de parent + 1 de CSP solo en prod). Derivar el host del request es frágil tras cualquier proxy; fijarlo por configuración es determinista.

## What Changes

- Nueva variable `PUBLIC_HOST` (en `www/.env`, `astro:env/server`, opcional): hostname público tal como lo ven los navegadores (p. ej. `mc.chrislabs.net`).
- `directo.astro` usa `PUBLIC_HOST` (normalizado a minúsculas) como `parent` del embed cuando está definida; si está vacía o es inválida, conserva el comportamiento actual (`Astro.url.hostname`), así el desarrollo local no necesita configurarla.
- `PUBLIC_HOST` documentado en `www/.env.example` + README (sección del directo); en labserv001 va en el `.env` del target (`~/services/net.chrislabs/mc/www/.env`).
- Prueba unitaria del resolvedor de parent (puro, sin SSR) en `test/` + cableado en `npm test`; la suite `test/directo.test.mjs` existente pasa a verde en prod.

## Capabilities

### New Capabilities

- `www-directo`: página y sección del directo de Twitch (gating por canal, embed con parent correcto, estado offline sin canal).

### Modified Capabilities

(none — `www-site` no cubre el embed de Twitch; el fix añade comportamiento nuevo bajo `www-directo`.)

## Impact

- Affected: `www/src/lib/stream.ts` (resolvedor puro), `www/src/pages/directo.astro` (uso), `www/astro.config.mjs` (schema `astro:env`), `www/.env.example` + `www/README.md` (docs), `www/test/stream-parent.test.mjs` (nuevo, + cableado en `package.json`), `.env` del target en labserv001 (valor `mc.chrislabs.net`, host-only).
- Systems: ninguno nuevo; el deploy estándar (`www:build/push/deploy`) lleva el fix a prod.
- Out of scope: tocar el túnel/DNS/compose; `og:`/canonical (candidatos futuros del mismo valor, no incluidos); unit tests de forms (change separado).
