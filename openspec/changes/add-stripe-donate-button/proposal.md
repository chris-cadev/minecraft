# Proposal

## Why

El server cuesta ~$103/mes solo de luz y no existe ninguna forma visible de aportar. Publicar la CLABE en la web expone nombre + banco y es scrapeable, así que la opción segura es un botón que redireccione a Stripe (Payment Link): cero datos bancarios en el sitio, donador sin cuenta, tarjeta + OXXO + SPEI formal.

## What Changes

- Nuevo contrato de entorno para donar, leído por request como `SERVERS_JSON`:
  - `STRIPE_DONATE_URL` (Payment Link Stripe, ej. `https://buy.stripe.com/...`). Vacío = sin botón, la página sigue 200.
  - `DONACIONES_META` (default `120`) y `DONACIONES_MES` (`YYYY-MM`, default mes en curso). Solo etiquetan la meta, no calculan nada todavía.
- Nuevo botón de donación que redirecciona fuera del sitio (link externo `target="_blank" rel="noopener"`, sin secretos en el cliente, sin JS requerido).
- Entrada mínima en el landing: link secundario en `Hero` (`Apoyar el server`) + sección `<Donar />` mínima (título, nota voluntaria, botón). Sin barra, sin muro, sin tops.
- Documentación en `.env.example` + compose (`www` lee las 3 vars, `admin` no cambia).
- Texto legal/EULA mínimo junto al botón: `Voluntario, sin ventajas en juego. No afiliado a Mojang.`

## Capabilities

### New Capabilities

- `www-donations`: botón de donación Stripe por redirect + configuración por entorno (URL, meta, mes), con estado vacío cuando no hay URL.

### Modified Capabilities

- Ninguna. `www-site` no cambia sus requirements: el botón vive en la nueva capability y no altera navegación ni secciones existentes.

## Impact

- Afecta: `www/src/pages/index.astro`, `www/src/components/Hero.astro`, nuevo `www/src/components/Donar.astro`, `www/.env.example`, `www/docker-compose.yml` + `docker-compose.labserv001.yml` (solo env passthrough).
- No afecta: SQLite (sin migración, sin tabla `donations`), `/admin/`, middleware auth, whitelist, túnel Cloudflare.
- Fuera de alcance (cambios 2/3 separados): barra con hover + nubecita de donadores, avatares 3D por nick (Minotar/Crafatar, solo URL), página detalle/tops al picar la barra, webhook Stripe auto, compartir externo en redes (descartado).
