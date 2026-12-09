# Tasks

## 1. Página de ayuda `/support`

- [x] 1.1 Crear `www/src/pages/support.astro` (Base + Header/Footer, `guias.css`, portada + secciones Entrar/Whitelist/Plugins/Discord/Donaciones/Directo con `details` por problema y aviso de IP por privado) y verificar que `npm run build` pasa y la ruta responde 200 con H1 único y render completo sin JavaScript
- [x] 1.2 Revisar copy ES de `/support` (sin fechas/horarios prometidos, enlaces a `/#paso1`, `/#whitelist`, `/#discord`, `/plugins`) y verificar que cada enlace interno resuelve a una sección o ruta existente

## 2. Páginas legales `/privacy-policy` y `/terms-of-service`

- [x] 2.1 Crear `www/src/pages/privacy-policy.astro` (mismo layout; secciones datos/finalidad/almacenamiento SQLite-Stripe-Discord/conservación/derechos y contacto, nota de no-bancarios y Umami condicional) y verificar build + 200 sin JS con los apartados presentes
- [x] 2.2 Crear `www/src/pages/terms-of-service.astro` (mismo layout; elegibilidad grupo privado + whitelist/conducta/moderación y rangos/sin SLA/no afiliación Mojang/donaciones voluntarias no reembolsables salvo error) y verificar build + 200 sin JS con los apartados presentes

## 3. Navegación e integración

- [x] 3.1 Añadir enlaces a `/support`, `/privacy-policy` y `/terms-of-service` en el `nav` secundario de `www/src/components/Footer.astro` sin reordenar los actuales y verificar que aparecen en `/`, `/plugins` y las tres páginas nuevas
- [x] 3.2 Verificación integrada: build limpio, `/support` + `/privacy-policy` + `/terms-of-service` responden 200, `/support/xyz` responde 404, las tres páginas llevan título/descripción ES + skip-link + tracking vía `Base` como el resto de públicas, y revisión visual a 390px y escritorio contra `/plugins`
