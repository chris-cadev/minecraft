# Proposal

## Why

El sitio guía a amigos no técnicos hasta entrar al servidor, pero el copy actual mezcla voces (yo / nosotros / sistema), repite la misma idea con 3-4 términos distintos y deja placeholders visibles (`Aquí irá foto`, `Launcher alternativo → #p1`). Eso genera fricción cognitiva y desconfianza justo donde se pide la whitelist.

## What Changes

- Unificar voz a primera persona plural + tuteo amistoso casual (Tijuana) en todas las páginas públicas (`/`, `/directo`, `/plugins`, `/support`, `/privacy-policy`, `/terms-of-service`) y componentes (`Hero`, `ServerGrid`, `Discord`, `Tutorial`, `RulesFaq`, `WhitelistForm/Card`, `Donar`, `LaunchersLibres`, `PluginsTeaser`, `Directo`, `Header`, `Footer`).
- Fijar glosario único: `nick` (no `nombre exacto de jugador`), `mundos` (no `servidores` para el jugador), `Pedir acceso` (único CTA, no `Pedir whitelist`), `aviso en Discord` (única forma, no `anuncia Discord`).
- Eliminar vicios bloqueadores sin reescribir estructura: pleonasmo (`PC con Windows... En móvil también`), tautología (`mundo privado solo para amigos`), anfibología (`versión del aviso`, `tu mundo e IP`, `IP privada vs Copiar pública`), solecismo (`solo entra quien apuntemos` → `a quien`, `abre normal` → `abre bien`), `password` → `contraseña` (comando queda `/register`), `-mente` y voz pasiva innecesarias.
- Quitar o neutralizar placeholders visibles al usuario (`Aquí irá foto: ...` ×6, `Enlace a tu launcher`, `Launcher alternativo → #p1`) con texto honesto `Foto pendiente de la banda` o enlace real, sin añadir fotos nuevas.
- Unificar repeticiones globales: `última estable (ahora 1.21)` a una sola fórmula, `Te apuntamos a mano` a una sola ocurrencia, `No la compartas fuera del grupo` a una sola ocurrencia, conteo `3 mundos` hardcodeado → dinámico o genérico.
- Sin cambios de lógica, rutas, estilos, ni reorden de secciones. Sin nuevas fotos, videos ni tracking.

## Capabilities

### New Capabilities
- `www-wording`: voz, terminología, microcopy y reglas anti-vicios para todo el sitio público. Cubre glosario, tono, headlines, CTAs, ayudas de formulario y estados vacíos.

### Modified Capabilities
<!-- Ninguna: no cambian REQUIREMENTS existentes, solo el copy que los realiza. `www-site` sigue exigiendo paridad visual y copy en español; este change fija ese copy. -->

## Impact

- Solo texto en `www/src/components/*.astro` y `www/src/pages/*.astro` (Hero, ServerGrid, Discord, Tutorial, RulesFaq, WhitelistForm/Card, Donar, LaunchersLibres, PluginsTeaser, Directo, StreamEmbed copy, support, plugins, directo, privacy-policy, terms-of-service, Header, Footer).
- Sin cambios en `lib/`, APIs, DB, env, Docker, ni CSS estructural (solo copy).
- Riesgo principal: contradicción IP pública (ServerGrid Copiar) vs IP privada por DM — este change la hace explícita en texto, no cambia el mecanismo.
