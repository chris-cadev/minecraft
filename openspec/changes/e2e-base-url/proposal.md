# Proposal

## Why

Las suites de UI (`lightbox`, `video`) solo corren contra el preview local (`:4399`): no hay forma de evaluar `https://mc.chrislabs.net` con el navegador real, justo donde aparecieron los problemas (embed de Twitch con `parent` incorrecto). Además el ayudante compartido se llama `harness`, jerga menos reconocible que el término de la industria.

## What Changes

- Nueva variable `E2E_BASE_URL` (en `www/.env`): vacía o localhost → flujo actual (build + `astro preview` + Chromium); con valor `https://mc.chrislabs.net` → modo prod (sin build, sin preview, el navegador va directo a esa base).
- Renombre `www/test/harness.mjs` → `www/test/fixtures.mjs` (mismo API: `abrir/cerrar/ev/clic/tecla/ok/resumen`), actualizando imports de las suites y menciones en `www/README.md`.
- Nuevo script `test:ui:prod` (`E2E_BASE_URL` + `UI_SKIP_BUILD=1`); `test:ui` documenta ambas variantes.
- Regla de seguridad prod: las suites que escriben (whitelist POST, admin, stripe webhook) se saltan en modo prod salvo que sean auto-limpiables; por defecto solo lectura.
- Docs en `www/.env.example` + sección de pruebas del README.

## Capabilities

### New Capabilities

(none — tooling-only change, no product behavior changes.)

### Modified Capabilities

(none — `skip_specs: true` in `.openspec.yaml`.)

## Impact

- Affected: `www/test/fixtures.mjs` (renombre + lógica de target), suites `test/*.test.mjs` (imports + guard de escritura), `www/package.json` (script), `www/.env.example`, `www/README.md` (docs de pruebas).
- Systems: Chromium del sistema + CDP como hoy; sin cambios en CI (no hay), sin cambios en producto, compose o deploy.
- Out of scope: nuevas suites de cobertura (solo el cableado para dirigirlas), unit tests de forms (change separado).
