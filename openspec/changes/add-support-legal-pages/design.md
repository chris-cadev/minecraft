# Design

## Context

Ver `proposal.md` (Why) y `specs/` para el contrato de comportamiento. Estado actual: `www/src/pages/` solo tiene `index.astro`, `directo.astro`, `plugins.astro` (+ `admin/`, `overlay/`, `api/`); el patrón probado para página estática secundaria es `plugins.astro` — `Base` + `Header` + `Footer`, `guias.css` importado, bloque `.portada` con kicker/H1/descripción/acciones y secciones `.seccion` con `.rejilla-guias`/`.guia` y `details` para FAQ. `Footer.astro` tiene un `nav` secundario con 4 enlaces. Sitio SSR (`output: 'server'`); las páginas estáticas responden 200 por request sin fetch de datos.

## Goals / Non-Goals

**Goals:**
- Tres rutas públicas nuevas con el mismo chrome visual y cero JS propio.
- Contenido ES redactado acorde al servidor real (whitelist SQLite, Stripe Payment Link externo, Umami opcional, Discord por privado, sin SLA).

**Non-Goals:**
- Sin i18n/enrutado multi-idioma, sin CMS ni content collections, sin cambios de auth/admin/API/BD/env/despliegue.
- Sin asesoría jurídica: los textos son reglas internas de un grupo privado, revisables por el dueño.

## Decisions

- **Tres ficheros `src/pages/*.astro`** (`support.astro`, `privacy-policy.astro`, `terms-of-service.astro`) con frontmatter mínimo (solo imports) y markup inline, siguiendo `plugins.astro` al pie de la letra (portada + secciones, `guias.css`, `<style>` local solo para `.portada`). Alternativa considerada: colección de contenido Markdown — descartada porque el proyecto no usa content collections y rompería la paridad visual/tipográfica con el resto del sitio.
- **Sin componentes nuevos**: se reutilizan `Base`, `Header`, `Footer` y clases de `guias.css` (`.guia`, `.divisor`, `.aviso`, `details/summary` para el FAQ de soporte). Alternativa: componente `LegalLayout` compartido — descartado por sobrediseño para 3 páginas con portadas distintas.
- **Footer**: añadir los 3 enlaces al `nav[aria-label="Enlaces secundarios"]` existente, sin reordenar los actuales. No se toca `Header` (en móvil los secundarios se ocultan y el header ya tiene 5 enlaces).
- **Contenido** (redacción final en apply; esquema fijo aquí): `/support` → secciones Entrar al servidor / Whitelist / Comandos y plugins / Discord / Donaciones / Estado del directo, con `details` por problema y `p.aviso` para “pide IP por privado, nunca se publica”; `/privacy-policy` → Datos que recogemos / Finalidad / Dónde viven / Conservación / Tus derechos y contacto / Pagos y analítica; `/terms-of-service` → Elegibilidad / Conducta / Moderación y rangos / Disponibilidad sin SLA / No afiliación a Mojang / Donaciones.
- **Metadatos ES por página** vía props `title`/`description` de `Base` (único `h1` por página, `aria-labelledby` en secciones como en `plugins.astro`). Tracking Umami heredado de `Base` sin código adicional; `PUBLIC_ONLY=1` no afecta (solo oculta `/admin*`).

## Risks / Trade-offs

- [Texto legal impreciso] → Mitigación: redactar en tono descriptivo (“recogemos X para Y”), incluir nota de “grupo privado, textos internos revisables” y evitar cifras/plazos inventados (retención expresada como criterio, no como días).
- [Deriva visual si `plugins.astro` cambia] → Mitigación: copiar solo clases canónicas de `guias.css`, sin nuevos tokens; verificación visual contra `/plugins` en la tarea de revisión.
- [Rutas fantasma si falla el DNS público] → No aplica: las rutas son relativas al host servido (túnel Cloudflare o localhost), no dependen de `mc.chrislabs.net` resoluble en build.

## Migration Plan

- Despliegue: aditivo, sin migraciones. `mise run www:build` + redeploy habitual de `www`; rollback = revertir los 3 ficheros + `Footer.astro`.
- Verificación: `curl -s -o /dev/null -w '%{http_code}'` a `/support`, `/privacy-policy`, `/terms-of-service` (200) y a `/support/xyz` (404); carga sin JS con enlaces de footer visibles.

## Open Questions

Ninguna: el contenido exacto se redacta en apply dentro del esquema fijado arriba.
