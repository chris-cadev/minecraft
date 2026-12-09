# Tasks

## 1. Contrato env + docs

- [x] 1.1 Añadir `STRIPE_DONATE_URL`, `DONACIONES_META`, `DONACIONES_MES` a `www/.env.example` con comentarios (formato URL, defaults 120/mes en curso) y verificar que el archivo documenta el empty-state sin botón.
- [x] 1.2 Pasar las 3 vars en `www/docker-compose.yml` (servicio `www`) y documentarlas en `www/docker-compose.labserv001.yml`, verificando que `admin` no recibe cambios y que `PUBLIC_ONLY=1` sigue ocultando `/admin`.

## 2. Botón donar en el landing

- [x] 2.1 Crear `www/src/components/Donar.astro` (props: `donateUrl`, `meta`, `mes`; `id="donar"`, botón externo `target="_blank" rel="noopener"`, nota voluntaria + EULA, empty-state sin botón) y verificar render SSR con y sin URL mediante test `node --test`.
- [x] 2.2 Cablear `www/src/pages/index.astro` (leer las 3 env por request como `SERVERS_JSON`, defaults aplicados, pasar props a `<Donar />` después de `ServerGrid`) y verificar que con `STRIPE_DONATE_URL` vacía la página responde 200 sin botón.
- [x] 2.3 Añadir link secundario `Apoyar el server → #donar` en `Hero.astro` (solo cuando hay URL) con estilos del sistema y verificar navegación por ancla sin recarga y foco visible por teclado.

## 3. Verificación integrada

- [x] 3.1 Añadir/ajustar tests `node --test` (href exacto, `target/rel`, meta/mes por defecto, ausencia sin URL, sin secretos en HTML) y verificar con `npm test` o `node --test` en verde.
- [x] 3.2 Verificación manual end-to-end (curl 200 con/sin URL, click abre Payment Link real de Stripe, responsive 390px sin overflow, footer/EULA intactos) y verificar checklist en el PR.
