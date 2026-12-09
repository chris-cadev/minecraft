# Tasks

## 1. Resolvedor + cableado

- [x] 1.1 Añadir `PUBLIC_HOST` al schema `astro:env` (`www/astro.config.mjs`, server secret optional) y documentarlo en `www/.env.example` (vacío = request host, ejemplo comentado), y verificar que el build no exige la variable.
- [x] 1.2 Implementar el resolvedor puro de parent en `www/src/lib/stream.ts` (trim + minúsculas, válido = host simple, fallback al request host) y usarlo en `www/src/pages/directo.astro` en lugar de `Astro.url.hostname` directo, y verificar que el render local no cambia.
- [x] 1.3 Añadir `www/test/stream-parent.test.mjs` (node:test: host configurado gana, vacío/inválido → fallback, normalización) + cablearlo en el script `test` de `www/package.json`, y verificar que `npm test` pasa.

## 2. Deploy y verificación en prod

- [x] 2.1 Fijar `PUBLIC_HOST=mc.chrislabs.net` en el `.env` del target en labserv001 (host-only, sin commitear) y verificar con grep de solo-claves que quedó registrado.
- [x] 2.2 Correr `mise run www:build`, `mise run www:push` y `mise run www:deploy`, y verificar pull + `up -d` limpios en labserv001.
- [x] 2.3 Correr `npm run test:ui:prod` y verificar que la suite `directo` pasa a verde (parent == host, sin bloqueos frame-ancestors) sin escribir datos, y que el resto sigue igual.
