# Proposal

## Why

El wording actual repite "de amigos / entre amigos / para amigos / solo para amigos" en casi todas las páginas y componentes, lo que diluye su fuerza y hace que el sitio suene redundante en lugar de privado y cercano. Reducir ese uso a solo los puntos donde aporta (privacidad, whitelist, confianza) mejora legibilidad y credibilidad.

## What Changes

- Auditar cada página pública de `www/` (`/`, `/ayuda`, `/donar`, `/directo`, `/bonito`, `/plugins`, `/support`, `/privacy-policy`, `/terms-of-service`, `/404`) más componentes compartidos (`Header`, `Hero`, `Discord`, `Tutorial`, `RulesFaq`, `PluginsTeaser`, `ServerGrid`) y listar cada ocurrencia de `amig*`.
- Definir regla de uso: conservar "amigos/grupo" solo donde comunica una restricción o confianza real (aviso de privacidad "no compartir fuera del grupo", whitelist, Discord con invitación, términos/soporte); sustituir el resto por formulaciones neutras ("mundos con whitelist", "servidor privado", "la banda" solo donde ya existe tono Tijuana, o eliminar).
- Reescribir títulos, descripciones meta, hero, header tagline, tarjetas Discord/ServerGrid, tutorial paso 0, divisores FAQ, página plugins y legales para eliminar ~70% de menciones sin cambiar navegación, estructura ni funcionalidad.
- Mantener SEO y tono Tijuana-casual existente; no cambiar rutas, componentes, estilos ni lógica.

## Capabilities

### New Capabilities

- Ninguna — se reutiliza capacidad existente.

### Modified Capabilities

- `www-site`: cambia el requisito de copy en español — el copy público SHALL usar "amigos/grupo" solo en contextos de privacidad/confianza definidos, y redacción neutra en el resto, manteniendo paridad visual y jerarquía.

## Impact

- Afecta solo copy en `www/src/pages/*.astro` y `www/src/components/*.astro` (textos, `title`, `description` meta). Sin cambios de API, DB, estilos, routing o analítica.
- Riesgo bajo: revisión visual por página + `bun run check` / build para validar que no se rompan tests de copy si existen.
