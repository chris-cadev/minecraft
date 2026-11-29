# Proposal

## Why

El sitio ya tutea y evita el `usted` formal, pero suena neutro-parejo en todos los pasos y sin marcas tijuanenses de entre amigos; con referencias de escritura (RAE, Fundéu, guías de Comunicación Clara y léxico norteño) podemos subir cercanía sin caer en vulgaridad ni en guías de landing pages.

## What Changes

- Fija registro `tú` + `nosotros` cooperativo en todo el sitio público: imperativo `tú` para pasos (`pide, revisa, manda`) + `te avisamos / te hacemos paro` para acompañar, sin `usted` salvo cita literal.
- Suaviza órdenes con fórmulas de escritura conversacional: `porfa`, pregunta (`¿y si...?`), futuro cooperativo y `quédate tranqui / ponte trucha` solo en puntos de dolor (error, espera de acceso, Java, primer paso).
- Introduce 5-6 marcas tijuanenses seguras (fine-anywhere) en ayudas, vacíos y confirmaciones: `arre, compa, banda, cura/curada, hacer paro, qué onda/quiubo`; reserva spanglish funcional (`guachar, raite`) para ejemplos de chat, no para pasos.
- Prohíbe en voz UI lo `friends-only` y grosero como instrucción (`wey`, `qué pedo`, `a huevo`, `pinche`): solo citado como ejemplo, nunca en botones o pasos.
- Mantiene claridad: frases cortas, voz activa, un verbo por paso, afirmativo antes que doble negación; alterna `banda/nick` (neutros) con `compa/carnal/morro` para no excluir.
- Sin cambios de lógica, rutas, estilos ni reorden de secciones; solo copy en `.astro` públicos.

## Capabilities

### New Capabilities
- `www-tone`: tono tijuanense casual entre amigos con tuteo, imperativo suavizado y léxico norteño por niveles, para todo el sitio público.

### Modified Capabilities

## Impact

- Solo texto en `www/src/components/*.astro` y `www/src/pages/*.astro` (Hero, Tutorial, Discord, RulesFaq, WhitelistForm/Card, Donar, Directo, 404, support, plugins, privacy-policy, terms-of-service).
- Sin cambios en `lib/`, APIs, DB, env, Docker ni CSS estructural.
- Riesgo: sobre-tijuanizar y excluir o confundir con spanglish; se mitiga con lista cerrada por niveles y grep de verificación.
