# Proposal

## Why

El sitio `www/` no tiene las rutas `/support`, `/privacy-policy` ni `/terms-of-service`, que ya se anuncian como URLs públicas (`mc.chrislabs.net/...`). Sin ellas, cualquier enlace o visita directa devuelve 404 y el sitio carece de canal de ayuda y de textos legales básicos (privacidad y términos) acordes a un servicio que recoge PII (whitelist, donaciones Stripe, analítica Umami).

## What Changes

- Nueva ruta `GET /support` en español: página de ayuda con soluciones a problemas frecuentes (entrar al servidor, whitelist, comandos de plugins, Discord, donaciones) y vías de contacto, sin prometer horarios ni fechas.
- Nueva ruta `GET /privacy-policy` en español: qué datos se recogen (formulario whitelist, IP, donaciones vía Stripe, analítica Umami), con qué finalidad, dónde viven (SQLite `/data`, Stripe, Discord por privado) y cómo pedir corrección/borrado.
- Nueva ruta `GET /terms-of-service` en español: reglas de uso del servidor entre amigos (whitelist, conducta, rangos/permisos, disponibilidad sin SLA, donaciones no reembolsables salvo error).
- Las tres páginas usan el sistema visual existente (`Base` + `Header`/`Footer`, estilos `guias.css` como `/plugins`), con enlace de salto al contenido y jerarquía de encabezados preservada.
- `Footer.astro` enlaza a las tres páginas nuevas (además de los enlaces actuales a Normas/Ayuda/Discord/Plugins).

## Capabilities

### New Capabilities

- `www-support-legal`: páginas informativas y legales estáticas del sitio público (`/support`, `/privacy-policy`, `/terms-of-service`) con contenido en español, layout compartido y comportamiento sin JS.

### Modified Capabilities

- `www-site`: la paridad de navegación/secciones se extiende — el pie (`Footer.astro`) incluye enlaces secundarios a las tres páginas nuevas.

## Impact

- Afecta solo `www/`: tres ficheros nuevos en `src/pages/` (`support.astro`, `privacy-policy.astro`, `terms-of-service.astro`) y edición menor de `src/components/Footer.astro`.
- Sin cambios de APIs, BD, env vars, ni despliegue; rutas SSR públicas (200 sin JS, con tracking Umami vía `Base` como el resto de páginas públicas).
- Riesgo principal: los textos legales se redactan para este servidor privado entre amigos, no son asesoría jurídica; se marcan como tales y se asume revisión posterior del dueño.
