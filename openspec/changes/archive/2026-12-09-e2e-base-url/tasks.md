# Tasks

## 1. Rename harness → fixtures (sin cambio de comportamiento)

- [x] 1.1 Renombrar `www/test/harness.mjs` → `www/test/fixtures.mjs` (sin `harness` en identificadores ni comentarios) y actualizar los imports de `lightbox.test.mjs` y `video.test.mjs`, y verificar que `npm run test:ui` pasa igual que antes del rename.
- [x] 1.2 Actualizar las menciones a `test/harness.mjs` en `www/README.md` y verificar con grep que no queda ninguna referencia a `harness` en `www/`.

## 2. Target dirigidle por E2E_BASE_URL

- [x] 2.1 Leer `E2E_BASE_URL` en `fixtures.mjs`: host local/vacío → flujo actual (build + preview + navegar a preview); otro host → modo prod (sin build, sin preview, navegar a la base), validando la URL al arrancar y fallando rápido si es inválida, y verificar con `--dry-run`-equivalente (`E2E_BASE_URL` + log del modo elegido) que cada modo toma su rama.
- [x] 2.2 Hacer que `cerrar()` solo libere lo que abrió (sin tocar preview ajeno en modo prod) y verificar que en modo prod no se inicia ni se mata ningún proceso local salvo Chromium.
- [x] 2.3 Exponer el modo a las suites (p. ej. `ent.esProd`) y añadir el guard de escritura (saltar con mensaje salvo auto-limpieza) en las suites que escriban, y verificar que en modo prod las suites de solo lectura corren y las de escritura se saltan.

## 3. Scripts, env y docs

- [x] 3.1 Añadir el script `test:ui:prod` en `www/package.json` (`E2E_BASE_URL` + `UI_SKIP_BUILD=1`) y documentar ambas variantes en el `test:ui` existente, y verificar que ambos scripts arrancan el modo esperado.
- [x] 3.2 Documentar `E2E_BASE_URL` en `www/.env.example` (vacío = local, ejemplo comentado con `https://mc.chrislabs.net`) y en la sección de pruebas de `www/README.md` (incluyendo la regla prod-solo-lectura), y verificar que cada comando documentado corre tal cual está escrito.
- [x] 3.3 Correr la matriz completa en ambos modos (`npm test` unitario sin cambios, `npm run test:ui` local y `npm run test:ui:prod` contra prod) y verificar que local queda igual que antes y prod reporta PASS/FAIL reales sin escribir datos.
