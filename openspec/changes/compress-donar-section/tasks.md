# Tasks

## 1. Meta mensual a $200

- [x] 1.1 Subir el default de meta en `www/src/lib/donaciones.ts` (150→200) y actualizar asserts de default en `www/test/donaciones.test.mjs`; verificar con `node --test www/test/donaciones.test.mjs` desde `www/`.
- [x] 1.2 Actualizar `www/.env.example` (`DONACIONES_META=200` + comentario 4 apoyos) y `www/README.md` (defaults documentados) y verificar con `grep -n "DONACIONES_META" www/.env.example www/README.md` que ya no dice 150.
- [x] 1.3 Actualizar `docs/BARRA_DONACIONES.md` y `docs/COSTOS_DONACIONES.md` a meta $200 = 4 apoyos de $50 (manteniendo $103 de luz medidos como dato, más internet y sándwich del admin como destino del resto) y verificar con `grep -rn "150" docs/BARRA_DONACIONES.md docs/COSTOS_DONACIONES.md` sin restos de la meta vieja.
- [x] 1.4 Dejar nota en `www/docker-compose.labserv001.yml` (comentario) de que el `.env` del host debe fijar `DONACIONES_META=200` o vaciarlo para heredar el default, y verificar que el passthrough `${DONACIONES_META:-}` sigue intacto.

## 2. Compresión de Donar.astro

- [x] 2.1 Reescribir el encabezado: kicker con mes (`Cooperacha mensual · diciembre de 2026`), h2 actual, y barra con estados cortos (vacío/parcial con "Faltan N apoyos"/cubierto) conservando `role="progressbar"`, `aria-valuenow/min/max` y `aria-label`; verificar render SSR con `bun run build` y lectura de los 3 estados.
- [x] 2.2 Reemplazar descripción larga + `lista-confianza` + párrafo final por el bloque de transparencia (luz ~$103 medidos + internet + sándwich del admin, 2 frases) y una línea única de confianza que fusione: voluntario sin ventajas (una sola vez), 1 minuto sin cuenta, transferencia por privado en Discord (una sola vez) y link a términos; verificar con `grep -c "sin ventajas" www/src/components/Donar.astro` = 1 y `grep -c "Discord" ` en la sección = 1, sin `—` en el archivo.
- [x] 2.3 Comprimir el form a camino feliz: nick visible con placeholder y sin párrafo de ayuda, mensaje + checkbox de monto dentro de `<details>` "Cómo sales en la barra (opcional)" con los mismos `name` (`nick`, `mensaje`, `monto`) y defaults actuales; verificar que `pages/api/donaciones/intento.ts` acepta un POST solo con `nick` (test o `curl` de intento) y que sin JS el `<details>` nativo expande.
- [x] 2.4 Comprimir la lista de donadores a una fila horizontal de caras (32-40px, `loading="lazy"`, fallback Steve) con monto al lado solo si hay permiso y `aria-label`/`title` "nick donó" si no; sin mensajes ni fechas visibles; mantener máximo 10 y verificar con render de fixture (0, 3, 11 donadores, uno con monto oculto) en el build o test de componente.
- [x] 2.5 Actualizar el comentario de `TICKET` en `Donar.astro` (`200 = 4 apoyos`) y revisar que los anclajes que usa `add-umami-events-tracking` (`id="donar"`, botón, link a transferencia) siguen existiendo con los mismos `href`/target; verificar con `grep -n "id=\"donar\"\|donar-form\|/discord" www/src/components/Donar.astro`.

## 3. Verificación integral

- [x] 3.1 Correr `bun run build` y la suite de tests de `www/` (`node --test www/test/` o el runner del README), ajustando asserts de copy viejos que referencien `$150`, "3 apoyos" o los bullets eliminados, sin relajar las reglas de `remove-ai-muletillas-www`.
- [x] 3.2 Revisar la sección en 390px y con lector de pantalla mental (orden: kicker → h2 → barra → transparencia → nick+botón → fila de donadores → línea de confianza): el botón queda visible sin pasar por párrafos, foco visible con teclado y `aria-labelledby` intacto; verificar en el HTML generado del build.
- [x] 3.3 Probar el flujo end-to-end en local con `STRIPE_DONATE_URL` de test: intento con solo nick (sin abrir `<details>`) → 303 con `client_reference_id`, mensaje vacío y monto visible en la fila admin; y empty-state sin URL (página 200 sin sección de botón); verificar en `www/test/donaciones.test.mjs` o manualmente con el server de preview.

## Workflow follow-up

- Antes de archivar este change, archivar `add-donations-intent-webhook` para que exista `openspec/specs/donations/spec.md` (base del delta MODIFIED).
- En el deploy: fijar `DONACIONES_META=200` (o vacío) en el `.env` de labserv001 y redeployar `www`.
