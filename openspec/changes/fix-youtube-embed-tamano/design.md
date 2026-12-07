# Design

## Context

See proposal.md (Why). `VideoYoutube.astro` define su CSS con alcance de Astro; el iframe que el script inyecta al picar play sale sin `data-astro-cid` y la regla de llenado no le aplica → cuadrito 300×150. `VideoPlayer.astro` ya resolvió este mismo caso con `<style is:global>` (documentado en su cabecera). Hay dos componentes con fachada+caja 16/9+nodo dinámico (`VideoPlayer`, `VideoYoutube`) y vendrán más (Twitch, futuros embeds).

## Goals / Non-Goals

- Goals: el iframe llena el marco; un solo lugar reusable con las reglas de nodos dinámicos para no repetir el error en el próximo embed.
- Non-Goals: unificar las clases de ambos componentes (se quedan `.video-caja` y `.video-youtube`); no tocar `StreamEmbed` ni el diálogo de FAQ.

## Decisions

1. **Hoja global compartida `src/styles/embeds.css`, importada una vez en `Base.astro`.**
   Por qué: un solo dueño para "estilos de nodos que crea JS" (cajas 16/9, reglas de llenado `width/height 100%`, badges de play). Cada componente nuevo la reutiliza en vez de copiar el patrón. Alternativa descartada: `is:global` por componente (funciona pero deja N copias del mismo truco y el próximo embed lo vuelve a olvidar — justo lo que pide el usuario evitar).
2. **Migrar ahí las reglas dinámicas de ambos componentes (`VideoPlayer` + `VideoYoutube`), dejando en cada `.astro` solo lo estático.**
   Por qué: el bug vive en la frontera SSR/script; juntar esas reglas en un archivo con cabecera que explique la restricción ("Astro no propaga `data-astro-cid` a nodos creados por script") convierte el truco en contrato visible. Alternativa descartada: atributos `width/height` inline en el iframe (llena el marco pero duplica números mágicos por componente).
3. **Prueba UI de regresión reutilizable: clic → el iframe mide igual que la caja.**
   Por qué: el repo ya tiene arnés Chromium+CDP (`test/fixtures.mjs`) y suites por componente; una aserción de llenado en la suite de videos (y equivalente en la de `VideoPlayer` si se toca) impide que el cuadrito vuelva en silencio.

## Risks / Trade-offs

- [Global CSS ensancha alcance] → Mitigación: selectores ya específicos (`.video-youtube iframe`, `.video-caja ...`), mismo presupuesto que los `is:global` actuales.
- [Mover reglas de `VideoPlayer` puede romper su suite] → Mitigación: correr `npm run test:ui:video` tras la migración; rollback = revertir un archivo.
- [Base `www-videos` aún sin archivar] → Mitigación: ver proposal (archivar `add-videos-seccion` primero o fusionar).

## Migration Plan

Deploy estándar (`www:build/push/deploy`); rollback = revertir `VideoYoutube.astro` + `embeds.css` + redeploy.

## Open Questions

Ninguna.
